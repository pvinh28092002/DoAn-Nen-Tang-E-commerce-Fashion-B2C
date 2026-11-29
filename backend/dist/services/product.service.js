import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";
import { Prisma } from "../generated/prisma/client.js";
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];
async function getAvailableStoreFilters() {
    const variants = await prisma.productVariant.findMany({
        where: {
            isActive: true,
            stockQuantity: { gt: 0 },
            product: { status: "ACTIVE" },
        },
        select: { size: true, color: true },
    });
    const sizeSet = new Set();
    const colorSet = new Set();
    for (const variant of variants) {
        const size = variant.size?.trim();
        const color = variant.color?.trim();
        if (size)
            sizeSet.add(size);
        if (color)
            colorSet.add(color);
    }
    const sizes = Array.from(sizeSet).sort((a, b) => {
        const idxA = SIZE_ORDER.indexOf(a.toUpperCase());
        const idxB = SIZE_ORDER.indexOf(b.toUpperCase());
        if (idxA !== -1 && idxB !== -1)
            return idxA - idxB;
        if (idxA !== -1)
            return -1;
        if (idxB !== -1)
            return 1;
        return a.localeCompare(b, undefined, {
            numeric: true,
            sensitivity: "base",
        });
    });
    const colors = Array.from(colorSet).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    return { sizes, colors };
}
async function getDescendantCategoryIds(rootCategoryId) {
    const categories = await prisma.category.findMany({
        select: { id: true, parentId: true },
    });
    const childrenByParent = new Map();
    for (const category of categories) {
        if (!category.parentId)
            continue;
        const siblings = childrenByParent.get(category.parentId) ?? [];
        siblings.push(category.id);
        childrenByParent.set(category.parentId, siblings);
    }
    const ids = [rootCategoryId];
    const visited = new Set(ids);
    for (let index = 0; index < ids.length; index += 1) {
        const currentId = ids[index];
        const children = childrenByParent.get(currentId) ?? [];
        for (const childId of children) {
            if (!visited.has(childId)) {
                visited.add(childId);
                ids.push(childId);
            }
        }
    }
    return ids;
}
export async function getActiveProducts(query) {
    const { page, pageSize, search, categoryId, sort, sizes, colors, minPrice, maxPrice, } = query;
    const categoryIds = categoryId
        ? await getDescendantCategoryIds(categoryId)
        : undefined;
    const hasVariantFilters = Boolean(sizes?.length) ||
        Boolean(colors?.length) ||
        minPrice !== undefined ||
        maxPrice !== undefined;
    const where = {
        status: "ACTIVE",
        ...(categoryIds && { categoryId: { in: categoryIds } }),
        ...(search && {
            OR: [
                { name: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
            ],
        }),
        ...(hasVariantFilters && {
            variants: {
                some: {
                    isActive: true,
                    stockQuantity: { gt: 0 },
                    ...(sizes?.length && { size: { in: sizes } }),
                    ...(colors?.length && { color: { in: colors } }),
                    ...((minPrice !== undefined || maxPrice !== undefined) && {
                        price: {
                            ...(minPrice !== undefined && { gte: minPrice }),
                            ...(maxPrice !== undefined && { lte: maxPrice }),
                        },
                    }),
                },
            },
        }),
    };
    const skip = (page - 1) * pageSize;
    if (sort === "price_asc" || sort === "price_desc") {
        const conditions = [
            Prisma.sql `p.status = 'ACTIVE'::"ProductStatus"`,
        ];
        if (categoryIds) {
            conditions.push(Prisma.sql `p."categoryId" IN (${Prisma.join(categoryIds)})`);
        }
        if (search) {
            conditions.push(Prisma.sql `(
          POSITION(LOWER(${search}) IN LOWER(p.name)) > 0
          OR POSITION(LOWER(${search}) IN LOWER(COALESCE(p.description, ''))) > 0
          OR POSITION(LOWER(${search}) IN LOWER(p.slug)) > 0
        )`);
        }
        if (hasVariantFilters) {
            const variantConditions = [
                Prisma.sql `fv."productId" = p.id`,
                Prisma.sql `fv."isActive" = true`,
                Prisma.sql `fv."stockQuantity" > 0`,
            ];
            if (sizes?.length) {
                variantConditions.push(Prisma.sql `fv.size IN (${Prisma.join(sizes)})`);
            }
            if (colors?.length) {
                variantConditions.push(Prisma.sql `fv.color IN (${Prisma.join(colors)})`);
            }
            if (minPrice !== undefined) {
                variantConditions.push(Prisma.sql `fv.price >= ${minPrice}`);
            }
            if (maxPrice !== undefined) {
                variantConditions.push(Prisma.sql `fv.price <= ${maxPrice}`);
            }
            conditions.push(Prisma.sql `EXISTS (
          SELECT 1
          FROM "ProductVariant" fv
          WHERE ${Prisma.join(variantConditions, " AND ")}
        )`);
        }
        const whereSql = Prisma.join(conditions, " AND ");
        const orderSql = sort === "price_asc"
            ? Prisma.sql `vp.min_price ASC NULLS LAST, p."createdAt" DESC, p.id ASC`
            : Prisma.sql `vp.min_price DESC NULLS LAST, p."createdAt" DESC, p.id ASC`;
        const [[rows, totalItems], availableFilters] = await Promise.all([
            prisma.$transaction([
                prisma.$queryRaw `
          SELECT p.id
          FROM "Product" p
          LEFT JOIN LATERAL (
            SELECT MIN(v.price) AS min_price
            FROM "ProductVariant" v
            WHERE v."productId" = p.id
              AND v."isActive" = true
              AND v."stockQuantity" > 0
          ) vp ON true
          WHERE ${whereSql}
          ORDER BY ${orderSql}
          LIMIT ${pageSize}
          OFFSET ${skip}
        `,
                prisma.product.count({ where }),
            ]),
            getAvailableStoreFilters(),
        ]);
        const orderedIds = rows.map((row) => row.id);
        const unorderedItems = orderedIds.length > 0
            ? await prisma.product.findMany({
                where: { id: { in: orderedIds } },
                include: { variants: { where: { isActive: true } } },
            })
            : [];
        const itemById = new Map(unorderedItems.map((item) => [item.id, item]));
        const items = orderedIds
            .map((id) => itemById.get(id))
            .filter((item) => item !== undefined);
        return {
            items,
            page,
            pageSize,
            totalItems,
            totalPages: Math.ceil(totalItems / pageSize),
            availableFilters,
        };
    }
    const orderBy = sort === "name"
        ? [{ name: "asc" }, { id: "asc" }]
        : sort === "name_desc"
            ? [{ name: "desc" }, { id: "asc" }]
            : [{ createdAt: "desc" }, { id: "asc" }];
    const [[items, totalItems], availableFilters] = await Promise.all([
        prisma.$transaction([
            prisma.product.findMany({
                where,
                orderBy,
                skip,
                take: pageSize,
                include: { variants: { where: { isActive: true } } },
            }),
            prisma.product.count({ where }),
        ]),
        getAvailableStoreFilters(),
    ]);
    return {
        items,
        page,
        pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pageSize),
        availableFilters,
    };
}
export async function getProducts(query) {
    const { page, pageSize, search, categoryId, status } = query;
    const where = {
        ...(categoryId && { categoryId }),
        ...(status && { status }),
        ...(search && {
            OR: [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
            ],
        }),
    };
    const [items, totalItems] = await prisma.$transaction([
        prisma.product.findMany({
            where,
            orderBy: [{ name: "asc" }, { id: "asc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: { variants: true },
        }),
        prisma.product.count({ where }),
    ]);
    return {
        items,
        page,
        pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pageSize),
    };
}
export async function getProductById(id) {
    const product = await prisma.product.findUnique({
        where: { id },
        include: { variants: true },
    });
    if (!product) {
        throw new AppError(404, "Product not found");
    }
    return product;
}
export async function getActiveProductById(id) {
    const product = await prisma.product.findFirst({
        where: { id, status: "ACTIVE" },
        include: { variants: { where: { isActive: true } } },
    });
    if (!product) {
        throw new AppError(404, "Product not found");
    }
    return product;
}
export async function getVariantsByProductId(id) {
    const existingProduct = await prisma.product.findFirst({
        where: { id, status: "ACTIVE" },
    });
    if (!existingProduct) {
        throw new AppError(404, "Product not found");
    }
    return prisma.productVariant.findMany({
        where: { productId: id, isActive: true },
    });
}
//Create
export async function createProduct(data) {
    const existingProduct = await prisma.product.findUnique({
        where: { slug: data.slug },
    });
    if (existingProduct) {
        throw new AppError(409, "Product with this slug already exists");
    }
    const existingCategory = await prisma.category.findUnique({
        where: { id: data.categoryId },
    });
    if (!existingCategory) {
        throw new AppError(404, "Category not found");
    }
    const { categoryId, ...productData } = data;
    return prisma.product.create({
        data: {
            ...productData,
            category: {
                connect: {
                    id: categoryId,
                },
            },
        },
    });
}
//Update
export async function updateProduct(id, data) {
    const existingProduct = await prisma.product.findUnique({ where: { id } });
    if (!existingProduct) {
        throw new AppError(404, "Product not found");
    }
    // Check if the category exists if categoryId is provided
    if (data.categoryId) {
        const existingCategory = await prisma.category.findUnique({
            where: { id: data.categoryId },
        });
        if (!existingCategory) {
            throw new AppError(404, "Category not found");
        }
    }
    //check duplicate slug if slug is provided and different from the existing one
    if (data.slug && data.slug !== existingProduct.slug) {
        const slugExists = await prisma.product.findUnique({
            where: { slug: data.slug },
        });
        if (slugExists) {
            throw new AppError(409, "Product with this slug already exists");
        }
    }
    const { categoryId, ...productData } = data;
    return prisma.product.update({
        where: { id },
        data: {
            ...productData,
            ...(categoryId && {
                category: {
                    connect: {
                        id: categoryId,
                    },
                },
            }),
        },
    });
}
//# sourceMappingURL=product.service.js.map