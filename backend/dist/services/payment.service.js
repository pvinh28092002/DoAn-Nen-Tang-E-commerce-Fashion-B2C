import { PayOS } from "@payos/node";
import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";
const payOS = new PayOS({
    clientId: process.env.PAYOS_CLIENT_ID,
    apiKey: process.env.PAYOS_API_KEY,
    checksumKey: process.env.PAYOS_CHECKSUM_KEY,
});
const requests = payOS.paymentRequests;
const options = { timeout: 5000, maxRetries: 0 };
const unavailable = () => new AppError(502, "Unable to verify PayOS payment");
const terminal = ["CANCELLED", "EXPIRED", "FAILED"];
export async function lockOrder(tx, orderId, userId) {
    const rows = await tx.$queryRaw `SELECT id FROM "Order" WHERE id = ${orderId}
    AND (${userId}::text IS NULL OR "userId" = ${userId}) FOR UPDATE`;
    if (!rows.length)
        throw new AppError(404, "Order not found");
}
async function settle(tx, payment, attempt, reference) {
    if (attempt.reference === reference)
        return;
    if (attempt.reference) {
        console.warn("Additional PayOS transfer for attempt", attempt.code);
        return;
    }
    await tx.paymentAttempt.update({ where: { code: attempt.code }, data: { status: "PAID", reference } });
    if (payment.status === "COMPLETED" || payment.status === "REFUNDED") {
        console.warn("PayOS transfer requires reconciliation", attempt.code);
        return;
    }
    // A cancelled order stays cancelled, with the transfer visible in admin reconciliation.
    await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "COMPLETED" } });
    await tx.payment.update({ where: { id: payment.id }, data: { status: "COMPLETED", transactionId: reference } });
    if (payment.payosOrderCode !== attempt.code)
        return payment.payosOrderCode;
}
export async function processPayOSWebhook(webhook) {
    const data = await payOS.webhooks.verify(webhook).catch(() => { throw new AppError(400, "Invalid PayOS webhook"); });
    if (data.code !== "00")
        return;
    if (!Number.isInteger(data.orderCode) || data.orderCode <= 0 || data.orderCode > 2147483647 ||
        !data.reference || !/^[a-f\d]{32}$/i.test(data.paymentLinkId) || data.currency !== "VND" || !Number.isSafeInteger(data.amount)) {
        throw new AppError(400, "Invalid payment reference or currency");
    }
    const where = { code: data.orderCode };
    const match = await prisma.paymentAttempt.findUnique({ where, select: { payment: { select: { orderId: true } } } });
    if (!match) {
        console.warn("Unmatched PayOS webhook");
        return;
    }
    const superseded = await prisma.$transaction(async (tx) => {
        await lockOrder(tx, match.payment.orderId, null);
        const attempt = await tx.paymentAttempt.findUniqueOrThrow({ where, include: { payment: { include: { order: true } } } });
        const { payment } = attempt;
        if (payment.method !== "BANK_TRANSFER" || !payment.order.totalAmount.eq(data.amount) ||
            (attempt.linkId && attempt.linkId !== data.paymentLinkId)) {
            throw new AppError(400, "Payment does not match an order");
        }
        if (payment.order.paymentStatus !== payment.status)
            throw new AppError(409, "Inconsistent payment");
        return settle(tx, payment, attempt, data.reference);
    });
    if (superseded) {
        await requests.cancel(superseded, "Order already paid", options)
            .catch(() => console.warn("Check superseded PayOS link", superseded));
    }
}
function verifyLink(order, attempt, link) {
    if (link.orderCode !== attempt.code || !order.totalAmount.eq(link.amount) ||
        !/^[a-f\d]{32}$/i.test(link.id) || (attempt.linkId && attempt.linkId !== link.id))
        throw unavailable();
}
function paidReference(link) {
    const reference = link.transactions[0]?.reference;
    if (link.amountPaid !== link.amount || link.amountRemaining !== 0 || !reference)
        throw unavailable();
    return reference;
}
function unpaid(link) {
    return link.amountPaid === 0 && link.amountRemaining === link.amount && !link.transactions?.length;
}
export async function closeUnpaidLinks(tx, order, payment) {
    const attempts = await tx.paymentAttempt.findMany({ where: { paymentId: payment.id }, orderBy: { code: "desc" } });
    if (attempts[0]?.code !== payment.payosOrderCode)
        throw unavailable();
    for (const attempt of attempts) {
        const { code } = attempt;
        let link = await requests.get(code, options).catch(() => { throw unavailable(); });
        verifyLink(order, attempt, link);
        if (link.status === "PENDING" && unpaid(link)) {
            link = await requests.cancel(code, "Order cancelled", options).catch(() => { throw unavailable(); });
            verifyLink(order, attempt, link);
        }
        if (link.status === "PAID") {
            await settle(tx, payment, attempt, paidReference(link));
            return false;
        }
        if (!terminal.includes(link.status) || !unpaid(link)) {
            throw new AppError(409, "Payment needs verification before cancellation");
        }
    }
    return true;
}
export async function bankPayment(userId, orderId, mode) {
    // Commit the code before contacting PayOS so a lost response cannot orphan a transfer.
    async function run(action, allocated) {
        return prisma.$transaction(async (tx) => {
            await lockOrder(tx, orderId, userId);
            const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { payment: true } });
            const { payment, reservationUntil } = order;
            if (payment?.method !== "BANK_TRANSFER" || payment.status !== order.paymentStatus) {
                throw new AppError(409, "Not an eligible bank payment");
            }
            const amount = order.totalAmount.toNumber();
            if (!order.totalAmount.isInteger() || !Number.isSafeInteger(amount) || amount <= 0)
                throw new AppError(409, "Invalid order total");
            if (order.status === "CANCELLED" || payment.status === "REFUNDED")
                return { amount, status: "CLOSED" };
            if (payment.status === "COMPLETED")
                return { amount, status: "COMPLETED" };
            if (order.status !== "PENDING")
                return { amount, status: "CLOSED" };
            const elapsed = () => reservationUntil && reservationUntil.getTime() <= Date.now();
            const code = payment.payosOrderCode;
            if (code !== null) {
                const where = { code, paymentId: payment.id };
                const attempt = await tx.paymentAttempt.findUniqueOrThrow({ where });
                // After a lost response, look up the committed code before resending the same request.
                const existing = allocated === code && attempt.status === "NEW"
                    ? null : await requests.get(code, options).catch(() => null);
                if (!existing && attempt.status === "NEW" && action !== "check") {
                    if (elapsed())
                        return { amount, status: "CLOSED" };
                    const returnUrl = (process.env.FRONTEND_URL ?? "http://localhost:5173") + "/orders/" + order.id + "/payment";
                    const created = await requests.create({
                        orderCode: code, amount, description: "Order " + code, returnUrl, cancelUrl: returnUrl,
                        expiredAt: order.reservationUntil ? Math.floor(order.reservationUntil.getTime() / 1000) : undefined,
                    }, options).catch(() => null);
                    if (created) {
                        if (created.amount !== amount || created.currency !== "VND" || created.orderCode !== code ||
                            !/^[a-f\d]{32}$/i.test(created.paymentLinkId))
                            throw unavailable();
                        const { accountNumber, description, paymentLinkId: linkId } = created;
                        await tx.paymentAttempt.update({ where, data: { linkId, accountNumber, description, status: created.status } });
                        if (created.status === "PENDING" && !elapsed())
                            return { amount, reservationUntil, status: "PENDING", linkId, accountNumber, description };
                        attempt.linkId = linkId;
                    }
                }
                else if (!existing) {
                    throw unavailable();
                }
                const link = existing ?? await requests.get(code, options).catch(() => { throw unavailable(); });
                verifyLink(order, attempt, link);
                if (link.status === "PAID") {
                    await settle(tx, payment, attempt, paidReference(link));
                    return { amount, status: "COMPLETED" };
                }
                const status = unpaid(link) ? link.status : "PROCESSING";
                if (status !== attempt.status || !attempt.linkId) {
                    await tx.paymentAttempt.update({ where, data: { status, linkId: link.id } });
                }
                if (status === "PROCESSING" || status === "UNDERPAID")
                    return { amount, status: "PROCESSING" };
                if (elapsed())
                    return { amount, status: "CLOSED" };
                if (link.status === "PENDING") {
                    return { amount, reservationUntil, status: "PENDING", linkId: link.id,
                        accountNumber: attempt.accountNumber, description: attempt.description };
                }
                if (!terminal.includes(link.status))
                    return { amount, status: "PROCESSING" };
                if (action !== "retry")
                    return { amount, status: link.status === "EXPIRED" ? "EXPIRED" : "FAILED" };
            }
            else {
                if (elapsed())
                    return { amount, status: "CLOSED" };
                if (action === "check")
                    return { amount, status: "READY" };
            }
            const attempt = await tx.paymentAttempt.create({ data: { paymentId: payment.id } });
            await tx.payment.update({ where: { id: payment.id }, data: { payosOrderCode: attempt.code, status: "PENDING" } });
            if (payment.status === "FAILED") {
                await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "PENDING" } });
            }
            return { amount, allocated: attempt.code };
        }, { timeout: 15000 });
    }
    const result = await run(mode);
    return result.allocated ? run("resume", result.allocated) : result;
}
//# sourceMappingURL=payment.service.js.map