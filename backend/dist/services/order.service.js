import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";
import { Prisma } from "../generated/prisma/client.js";
import { PayOS } from "@payos/node";
import { randomInt } from "node:crypto";
const payOS = new PayOS({
    clientId: process.env.PAYOS_CLIENT_ID,
    apiKey: process.env.PAYOS_API_KEY,
    checksumKey: process.env.PAYOS_CHECKSUM_KEY,
});
export async function createOrder(userId, orderData) {
    const { paymentMethod } = orderData;
    const orderCode = paymentMethod === "BANK_TRANSFER" ? randomInt(100_000_000, 1_000_000_000) : null;
    const cartItems = await prisma.cartItem.findMany({
        where: {
            cart: {
                userId: userId,
            },
        },
        include: {
            variant: {
                include: {
                    product: true,
                },
            },
        },
    });
    const shippingFee = 1000;
    if (!cartItems || cartItems.length === 0) {
        throw new AppError(400, "No items in the cart to create an order.");
    }
    if (orderData.expectedItems) {
        const expected = new Map(orderData.expectedItems.map(item => [item.id, item]));
        if (expected.size !== cartItems.length || cartItems.some(item => {
            const shown = expected.get(item.id);
            return shown?.quantity !== item.quantity || !item.variant.price.eq(shown.price);
        })) {
            throw new AppError(409, "Cart or prices changed. Refresh checkout to review the new total.");
        }
    }
    for (const item of cartItems) {
        if (item.quantity <= 0 || !item.variant.price.isInteger() || item.variant.price.lt(0)) {
            throw new AppError(409, "Invalid quantity or VND price");
        }
        if (!item.variant.isActive) {
            throw new AppError(400, `Product variant ${item.variant.sku} is no longer available.`);
        }
        if (item.variant.stockQuantity < item.quantity) {
            throw new AppError(400, `Insufficient stock for product: ${item.variant.product.name}`);
        }
    }
    for (const product of cartItems) {
        if (product.variant.product.status !== "ACTIVE") {
            throw new AppError(400, `Product ${product.variant.product.name} is not available for order.`);
        }
    }
    const subtotal = cartItems.reduce((sum, item) => sum.plus(item.variant.price.mul(item.quantity)), new Prisma.Decimal(0));
    const totalAmount = subtotal.plus(shippingFee);
    if (!Number.isSafeInteger(totalAmount.toNumber()))
        throw new AppError(400, "Invalid VND total");
    //Validate address
    let deliveryAddress;
    if ("addressId" in orderData) {
        deliveryAddress = await prisma.address.findFirst({
            where: {
                id: orderData.addressId,
                userId,
            },
        });
        if (!deliveryAddress) {
            throw new AppError(400, "Delivery address not found");
        }
    }
    else {
        deliveryAddress = orderData.address;
    }
    const saveAddress = "saveAddress" in orderData ? orderData.saveAddress : false;
    const newOrderData = {
        userId: userId,
        status: "PENDING",
        paymentStatus: "PENDING",
        recipient: deliveryAddress.recipient,
        phone: deliveryAddress.phone,
        address: deliveryAddress.address,
        city: deliveryAddress.city,
        district: deliveryAddress.district,
        ward: deliveryAddress.ward,
        totalAmount: totalAmount,
    };
    const orderItemsData = cartItems.map((item) => ({
        variantId: item.variantId,
        productName: item.variant.product.name,
        size: item.variant.size ?? "",
        color: item.variant.color ?? "",
        sku: item.variant.sku,
        price: item.variant.price,
        quantity: item.quantity,
    }));
    const newOrder = await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
            data: {
                ...newOrderData,
                items: {
                    create: orderItemsData,
                },
                payment: {
                    create: {
                        method: paymentMethod,
                        payosOrderCode: orderCode,
                        status: "PENDING",
                    },
                },
            },
            include: {
                items: true,
                payment: true,
            },
        });
        if (saveAddress && !("addressId" in orderData)) {
            await tx.address.create({
                data: {
                    userId,
                    recipient: deliveryAddress.recipient,
                    phone: deliveryAddress.phone,
                    address: deliveryAddress.address,
                    city: deliveryAddress.city,
                    district: deliveryAddress.district,
                    ward: deliveryAddress.ward || "",
                    isDefault: false,
                },
            });
        }
        const stockUpdatePromises = cartItems.map(async (item) => {
            const result = await tx.productVariant.updateMany({
                where: {
                    id: item.variantId,
                    isActive: true,
                    price: item.variant.price,
                    product: { status: "ACTIVE" },
                    stockQuantity: { gte: item.quantity },
                },
                data: {
                    stockQuantity: { decrement: item.quantity },
                },
            });
            if (result.count !== 1) {
                throw new AppError(409, `Availability or price changed: ${item.variant.product.name}`);
            }
        });
        await Promise.all(stockUpdatePromises);
        const deletedItems = await tx.cartItem.deleteMany({
            where: {
                cart: { userId },
                OR: cartItems.map(({ id, quantity, variantId }) => ({ id, quantity, variantId })),
            },
        });
        if (deletedItems.count !== cartItems.length) {
            throw new AppError(409, "Your cart changed during checkout. Please try again.");
        }
        return order;
    });
    if (orderCode !== null) {
        const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
        const returnUrl = frontendUrl + "/orders/" + newOrder.id + "/success";
        let paymentLink;
        try {
            paymentLink = await payOS.paymentRequests.create({
                orderCode,
                amount: totalAmount.toNumber(),
                description: "Order " + orderCode,
                returnUrl,
                cancelUrl: returnUrl + "?interrupted=1",
            });
        }
        catch {
            await cancelOrderById(userId, newOrder.id);
            throw new AppError(502, "Payment link unavailable. Check order history before retrying.");
        }
        const current = await getOrderById(userId, newOrder.id);
        if (current.status === "CANCELLED") {
            await closeLink(orderCode);
            throw new AppError(409, "Order already cancelled");
        }
        return { ...current, paymentCheckoutUrl: paymentLink.checkoutUrl };
    }
    return newOrder;
}
async function closeLink(code) {
    try {
        await payOS.paymentRequests.cancel(code, "Order cancelled");
    }
    catch {
        console.warn("PayOS link cancellation not confirmed");
    }
}
export async function processPayOSWebhook(webhook) {
    const data = await payOS.webhooks.verify(webhook).catch(() => { throw new AppError(400, "Invalid PayOS webhook"); });
    if (data.code !== "00")
        return;
    if (data.orderCode <= 0 || data.orderCode > 2147483647 || !data.reference || data.currency !== "VND") {
        throw new AppError(400, "Invalid payment reference or currency");
    }
    await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findUnique({
            where: { payosOrderCode: data.orderCode },
            include: { order: true },
        });
        if (!payment) {
            console.warn("Unmatched PayOS webhook");
            return;
        }
        if (payment.method !== "BANK_TRANSFER" || !payment.order.totalAmount.eq(data.amount)) {
            throw new AppError(400, "Payment does not match an order");
        }
        if (payment.order.paymentStatus !== payment.status)
            throw new AppError(409, "Inconsistent payment");
        if (payment.status === "COMPLETED" || payment.status === "REFUNDED")
            return;
        // A late transfer settles the payment even if cancellation won the order lock.
        const changed = await tx.order.updateMany({
            where: { id: payment.orderId, paymentStatus: payment.status },
            data: { paymentStatus: "COMPLETED" },
        });
        if (changed.count) {
            await tx.payment.update({
                where: { id: payment.id, status: payment.status },
                data: { status: "COMPLETED", transactionId: data.reference },
            });
        }
    });
}
export async function getOrders(userId) {
    const orders = await prisma.order.findMany({
        where: { userId },
        orderBy: {
            createdAt: "desc",
        },
        include: {
            payment: true,
            items: true,
        },
    });
    return orders;
}
export async function cancelOrderById(userId, orderId) {
    const cancelled = await prisma.$transaction(async (tx) => {
        const existingOrder = await tx.order.findFirst({
            where: {
                id: orderId,
                ...(userId !== null && { userId }),
            },
            include: {
                payment: true,
                items: true,
            },
        });
        if (!existingOrder) {
            throw new AppError(404, "Order not found");
        }
        if (existingOrder.status !== "PENDING") {
            throw new AppError(400, "Only pending orders can be cancelled");
        }
        const { payment, paymentStatus } = existingOrder;
        if (payment?.status !== paymentStatus || !["PENDING", "FAILED"].includes(paymentStatus)) {
            throw new AppError(409, "Only unpaid orders with consistent payment records can be cancelled");
        }
        const result = await tx.order.updateMany({
            where: {
                id: orderId,
                userId: existingOrder.userId,
                paymentStatus,
                status: "PENDING",
            },
            data: {
                status: "CANCELLED",
            },
        });
        if (result.count !== 1) {
            throw new AppError(409, "Order status changed; cancellation is no longer available");
        }
        // Restore the stock for every item in the order.
        for (const item of existingOrder.items) {
            await tx.productVariant.update({
                where: {
                    id: item.variantId,
                },
                data: {
                    stockQuantity: {
                        increment: item.quantity,
                    },
                },
            });
        }
        return tx.order.findUniqueOrThrow({
            where: { id: orderId },
            include: {
                items: true,
                payment: true,
            },
        });
    }, {
        maxWait: 10_000,
        timeout: 20_000,
    });
    if (cancelled.payment?.payosOrderCode)
        await closeLink(cancelled.payment.payosOrderCode);
    return cancelled;
}
export async function getOrderById(userId, orderId) {
    const order = await prisma.order.findUnique({
        where: { id: orderId, userId: userId },
        include: { items: true, payment: true },
    });
    if (!order) {
        throw new AppError(404, "Order not found");
    }
    return order;
}
export async function getAllOrdersAdmin(query) {
    const { page, pageSize, search, status, paymentStatus } = query;
    const where = {
        ...(status && { status }),
        ...(paymentStatus && { paymentStatus }),
        ...(search && {
            OR: [
                { id: { contains: search, mode: "insensitive" } },
                { recipient: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
            ],
        }),
    };
    const [items, totalItems] = await prisma.$transaction([
        prisma.order.findMany({
            where,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: { items: true, payment: true },
        }),
        prisma.order.count({ where }),
    ]);
    return {
        items,
        page,
        pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pageSize),
    };
}
export async function updateOrderStatus(orderId, updateData) {
    const { orderStatus, paymentStatus, refundConfirmed } = updateData;
    if (!!orderStatus === !!paymentStatus)
        throw new AppError(400, "Change one status at a time");
    if (orderStatus === "CANCELLED")
        return cancelOrderById(null, orderId);
    return prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
            where: { id: orderId },
            include: { payment: true },
        });
        if (!order)
            throw new AppError(404, "Order not found");
        if (order.payment?.status !== order.paymentStatus)
            throw new AppError(409, "Missing or inconsistent payment");
        const { status, payment } = order;
        const paid = payment.status === "COMPLETED";
        const cod = payment.method === "COD";
        if (orderStatus) {
            const next = { PENDING: "PROCESSING", PROCESSING: "SHIPPED", SHIPPED: "DELIVERED", DELIVERED: null, CANCELLED: null };
            if (next[status] !== orderStatus || !(paid || (cod && payment.status === "PENDING"))) {
                throw new AppError(409, "Invalid order step or payment not ready");
            }
        }
        else {
            const collection = cod && status !== "CANCELLED" && ["PENDING", "FAILED"].includes(payment.status) && paymentStatus === "COMPLETED";
            const refund = paid && refundConfirmed && paymentStatus === "REFUNDED" && (status === "CANCELLED" || status === "DELIVERED");
            if (!collection && !refund)
                throw new AppError(409, "Invalid or unconfirmed payment change");
        }
        const changed = await tx.order.updateMany({
            where: { id: orderId, status, paymentStatus: payment.status },
            data: { status: orderStatus, paymentStatus },
        });
        if (!changed.count)
            throw new AppError(409, "Order changed. Refresh before retrying.");
        if (paymentStatus) {
            await tx.payment.update({
                where: { orderId, status: payment.status },
                data: { status: paymentStatus },
            });
        }
        return tx.order.findUniqueOrThrow({
            where: { id: orderId },
            include: { items: true, payment: true },
        });
    });
}
export async function dashboard(range) {
    const offset = 7 * 3600000;
    const day = 86400000;
    const today = Math.floor((Date.now() + offset) / day) * day - offset;
    const since = range === "all" ? null : new Date(today - (Number(range) - 1) * day);
    const where = since ? { createdAt: { gte: since } } : {};
    const reconciliation = { status: "CANCELLED", paymentStatus: "COMPLETED" };
    const paid = Prisma.sql `
    JOIN "Payment" p ON p."orderId" = o.id
    WHERE o.status <> 'CANCELLED' AND o."paymentStatus" = 'COMPLETED' AND p.status = 'COMPLETED'
    ${since ? Prisma.sql `AND o."createdAt" >= ${since}::timestamp` : Prisma.empty}`;
    const [statuses, customers, products, recent, lowStock, alerts, alertCount, trend, best] = await prisma.$transaction([
        prisma.order.groupBy({ by: ["status"], where, _count: true }),
        prisma.user.count({ where: { role: "CUSTOMER" } }),
        prisma.product.count({ where: { status: "ACTIVE" } }),
        prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 6,
            select: { id: true, status: true, totalAmount: true, createdAt: true } }),
        prisma.productVariant.findMany({
            where: { isActive: true, product: { status: "ACTIVE" }, stockQuantity: { lte: 5 } },
            orderBy: { stockQuantity: "asc" }, take: 8,
            select: { productId: true, sku: true, stockQuantity: true },
        }),
        prisma.order.findMany({ where: reconciliation, orderBy: { updatedAt: "desc" }, take: 8,
            select: { id: true, totalAmount: true } }),
        prisma.order.count({ where: reconciliation }),
        prisma.$queryRaw `
        SELECT to_char(o."createdAt" + interval '7 hours', ${range === "all" ? "YYYY-MM" : "YYYY-MM-DD"}) AS period,
               SUM(o."totalAmount")::text AS sales
        FROM "Order" o ${paid} GROUP BY 1 ORDER BY 1`,
        prisma.$queryRaw `
        SELECT product.id, product.name, SUM(i.quantity)::int AS units
        FROM "OrderItem" i JOIN "ProductVariant" v ON v.id = i."variantId"
        JOIN "Product" product ON product.id = v."productId"
        JOIN "Order" o ON o.id = i."orderId" ${paid}
        GROUP BY product.id ORDER BY units DESC, product.id LIMIT 6`,
    ], { isolationLevel: "RepeatableRead" });
    const orders = statuses.reduce((sum, row) => sum + row._count, 0);
    const sales = trend.reduce((sum, row) => sum.plus(row.sales), new Prisma.Decimal(0));
    return { orders, sales, customers, products, statuses, recent, lowStock, alerts, alertCount, trend, best };
}
//# sourceMappingURL=order.service.js.map