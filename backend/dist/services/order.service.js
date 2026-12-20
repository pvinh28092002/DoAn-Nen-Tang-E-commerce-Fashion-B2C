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
    //validate stock availability for each item
    for (const item of cartItems) {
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
                    stockQuantity: { gte: item.quantity },
                },
                data: {
                    stockQuantity: { decrement: item.quantity },
                },
            });
            if (result.count !== 1) {
                throw new AppError(409, `Insufficient stock for product: ${item.variant.product.name}`);
            }
        });
        await Promise.all(stockUpdatePromises);
        const deletedItems = await tx.cartItem.deleteMany({
            where: {
                cart: { userId },
            },
        });
        if (deletedItems.count !== cartItems.length) {
            throw new AppError(409, "Your cart changed during checkout. Please try again.");
        }
        return order;
    });
    if (paymentMethod === "BANK_TRANSFER") {
        const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
        const orderCode = randomInt(100_000_000, 1_000_000_000);
        let paymentLink;
        try {
            paymentLink = await payOS.paymentRequests.create({
                orderCode,
                amount: Number(totalAmount.toFixed(0)),
                description: `Order ${newOrder.id}`.slice(0, 25),
                returnUrl: `${frontendUrl}/orders/${newOrder.id}/success`,
                cancelUrl: `${frontendUrl}/orders/${newOrder.id}/success`,
            });
            await prisma.payment.update({
                where: { orderId: newOrder.id },
                data: { payosOrderCode: orderCode },
            });
        }
        catch (error) {
            if (paymentLink)
                await payOS.paymentRequests
                    .cancel(orderCode, "Order setup failed")
                    .catch(() => undefined);
            await cancelOrderById(userId, newOrder.id);
            throw error;
        }
        return { ...newOrder, paymentCheckoutUrl: paymentLink.checkoutUrl };
    }
    return newOrder;
}
export async function processPayOSWebhook(webhook) {
    const data = await payOS.webhooks.verify(webhook);
    const payment = await prisma.payment.findUnique({
        where: { payosOrderCode: data.orderCode },
        include: { order: true },
    });
    if (!payment)
        return;
    if (Number(payment.order.totalAmount) !== data.amount) {
        throw new AppError(400, "Payment does not match an order");
    }
    if (data.code === "00" && payment.status !== "COMPLETED") {
        await prisma.$transaction([
            prisma.payment.update({
                where: { id: payment.id },
                data: { status: "COMPLETED" },
            }),
            prisma.order.update({
                where: { id: payment.orderId },
                data: { paymentStatus: "COMPLETED" },
            }),
        ]);
    }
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
    return prisma.$transaction(async (tx) => {
        const existingOrder = await tx.order.findFirst({
            where: {
                id: orderId,
                userId,
            },
            include: {
                items: true,
            },
        });
        if (!existingOrder) {
            throw new AppError(404, "Order not found");
        }
        if (existingOrder.status !== "PENDING") {
            throw new AppError(400, "Only pending orders can be cancelled");
        }
        // Change status only if it is still PENDING.
        const result = await tx.order.updateMany({
            where: {
                id: orderId,
                userId,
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
        return tx.order.findUnique({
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
    const { orderStatus, paymentStatus } = updateData;
    if (orderStatus === undefined && paymentStatus === undefined) {
        throw new AppError(400, "At least one status must be provided");
    }
    // Keep order and payment changes in the same transaction.
    return prisma.$transaction(async (tx) => {
        const existingOrder = await tx.order.findUnique({
            where: { id: orderId },
            include: { payment: true },
        });
        if (!existingOrder) {
            throw new AppError(404, "Order not found");
        }
        if (existingOrder.status === "CANCELLED") {
            throw new AppError(400, "Cannot change the status of a cancelled order");
        }
        if (orderStatus === "CANCELLED") {
            throw new AppError(400, "Use the cancellation flow to cancel an order");
        }
        if (paymentStatus !== undefined && !existingOrder.payment) {
            throw new AppError(409, "Cannot update payment status because this order has no payment record");
        }
        // Update the order fields that were actually provided.
        const updatedOrder = await tx.order.update({
            where: { id: orderId },
            data: {
                ...(orderStatus !== undefined && {
                    status: orderStatus,
                }),
                ...(paymentStatus !== undefined && {
                    paymentStatus,
                }),
            },
        });
        // Update the related payment only when requested.
        if (paymentStatus !== undefined) {
            await tx.payment.update({
                where: { orderId },
                data: { status: paymentStatus },
            });
        }
        // Return the complete updated order.
        return tx.order.findUnique({
            where: { id: updatedOrder.id },
            include: {
                items: true,
                payment: true,
            },
        });
    }, {
        maxWait: 10_000,
        timeout: 20_000,
    });
}
//# sourceMappingURL=order.service.js.map