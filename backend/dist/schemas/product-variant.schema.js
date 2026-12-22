import z from "zod";
export const createProductVariantSchema = z.object({
    productId: z.string().trim().min(1),
    price: z.number().int().positive(),
    stock: z.number().int().nonnegative(),
    sku: z.string().trim().min(1),
    size: z.string().trim().optional(),
    color: z.string().trim().optional(),
    images: z.array(z.string().url()).optional(),
});
export const updateProductVariantSchema = z.object({
    expectedStock: z.number().int().nonnegative().optional(),
    isActive: z.boolean().optional(),
    price: z.number().int().positive().optional(),
    stock: z.number().int().nonnegative().optional(),
    sku: z.string().trim().min(1).optional(),
    size: z.string().trim().nullish(),
    color: z.string().trim().nullish(),
    images: z.array(z.string().url()).optional(),
});
//# sourceMappingURL=product-variant.schema.js.map