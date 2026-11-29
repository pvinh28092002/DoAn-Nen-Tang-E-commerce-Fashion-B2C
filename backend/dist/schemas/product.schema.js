import { z } from "zod";
export const productSortValues = [
    "newest",
    "price_asc",
    "price_desc",
    "name",
    "name_desc",
];
const csvListSchema = z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
    if (!value)
        return undefined;
    const raw = Array.isArray(value) ? value : [value];
    const items = raw
        .flatMap((entry) => entry.split(","))
        .map((item) => item.trim())
        .filter(Boolean);
    return items.length > 0 ? Array.from(new Set(items)) : undefined;
});
const optionalPriceSchema = z.preprocess((value) => (value === "" || value === undefined ? undefined : value), z.coerce.number().min(0).optional());
export const storeProductsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(12),
    search: z.string().trim().max(200).optional().default(""),
    categoryId: z.string().trim().min(1).optional(),
    sizes: csvListSchema,
    colors: csvListSchema,
    minPrice: optionalPriceSchema,
    maxPrice: optionalPriceSchema,
    sort: z.enum(productSortValues).default("newest"),
});
export const adminProductsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(200).optional().default(""),
    categoryId: z.string().trim().min(1).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});
export const createProductSchema = z.object({
    categoryId: z.string().trim().min(1),
    name: z.string().trim().min(1),
    slug: z.string().trim().min(1),
    description: z.string().trim().optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});
export const updateProductSchema = z.object({
    categoryId: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    slug: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
});
//# sourceMappingURL=product.schema.js.map