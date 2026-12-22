import { z } from "zod";
const deliveryAddressSchema = z.object({
    recipient: z.string().trim().min(1),
    phone: z.string().trim().min(1),
    address: z.string().trim().min(1),
    city: z.string().trim().min(1),
    district: z.string().trim().min(1),
    ward: z.string().trim().optional(),
});
const paymentMethodSchema = z.enum(["BANK_TRANSFER", "COD"]);
const expectedItems = z.array(z.object({
    id: z.string().min(1),
    quantity: z.int().positive(),
    price: z.int().nonnegative(),
})).optional();
export const checkoutSchema = z.union([
    z.object({
        paymentMethod: paymentMethodSchema,
        expectedItems,
        addressId: z.string().trim().min(1),
    }),
    z.object({
        paymentMethod: paymentMethodSchema,
        expectedItems,
        address: deliveryAddressSchema,
        saveAddress: z.boolean().optional(),
    }),
]);
const orderStatusSchema = z.enum([
    "PENDING",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
]);
const paymentStatusSchema = z.enum([
    "PENDING",
    "COMPLETED",
    "FAILED",
    "REFUNDED",
]);
export const adminOrdersQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(200).optional().default(""),
    status: orderStatusSchema.optional(),
    paymentStatus: paymentStatusSchema.optional(),
});
export const updateOrderStatusSchema = z
    .object({
    refundConfirmed: z.boolean().optional(),
    orderStatus: orderStatusSchema.optional(),
    paymentStatus: paymentStatusSchema.optional(),
})
    .refine((data) => data.orderStatus !== undefined || data.paymentStatus !== undefined, { message: "At least one field must be provided" });
//# sourceMappingURL=order.schema.js.map