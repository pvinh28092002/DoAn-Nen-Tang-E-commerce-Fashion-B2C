import type { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";
import type { inventoryQuerySchema } from "../schemas/product-variant.schema.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";

type CreateProductVariantData = {
  productId: string;
  price: number;
  stock: number;
  sku: string;
  size?: string;
  color?: string;
  images?: string[];
};

type UpdateProductVariantData = {
  productId?: string;
  isActive?: boolean;
  price?: number;
  stock?: number;
  expectedStock?: number;
  sku?: string;
  size?: string | null;
  color?: string | null;
  images?: string[];
};

const lowStockLimit = 5;
export const stockAttention = {
  isActive: true, product: { status: "ACTIVE" }, stockQuantity: { lte: lowStockLimit },
} as const;

export async function getInventory({ page, pageSize, search, categoryId, stock }: z.infer<typeof inventoryQuerySchema>) {
  const where: Prisma.ProductVariantWhereInput = {
    ...(stock === "attention" && stockAttention),
    ...(stock === "out" && { stockQuantity: 0 }),
    ...(stock === "low" && { stockQuantity: { gt: 0, lte: lowStockLimit } }),
    ...(categoryId && { AND: { product: { categoryId } } }),
    ...(search && { OR: [
      { sku: { contains: search, mode: "insensitive" } },
      { product: { name: { contains: search, mode: "insensitive" } } },
    ] }),
  };
  const [items, totalItems] = await prisma.$transaction([
    prisma.productVariant.findMany({
      where, orderBy: [{ stockQuantity: "asc" }, { sku: "asc" }],
      skip: (page - 1) * pageSize, take: pageSize,
      select: {
        id: true, sku: true, color: true, size: true, stockQuantity: true, isActive: true, images: true,
        product: { select: { id: true, name: true, coverImage: true, status: true } },
      },
    }),
    prisma.productVariant.count({ where }),
  ]);
  return { items, page, pageSize, totalItems, totalPages: Math.ceil(totalItems / pageSize) };
}

export async function getVariantById(id: string) {
  const variant = await prisma.productVariant.findUnique({ where: { id, isActive: true, product: { status: "ACTIVE" } } });
  if (!variant) {
    throw new AppError(404, "Variant not found");
  }
  return variant;
}

export async function getVariantBySku(sku: string, admin: boolean) {
  const variant = await prisma.productVariant.findUnique({
    where: { sku, ...(!admin && { isActive: true, product: { status: "ACTIVE" } }) },
  });
  if (!variant) {
    throw new AppError(404, "Variant not found");
  }
  return variant;
}

//Create
export async function createVariant(data: CreateProductVariantData) {
  //Check duplication
  const existingVariant = await prisma.productVariant.findUnique({
    where: { sku: data.sku },
  });
  if (existingVariant) {
    throw new AppError(409, "Variant with this sku already exists");
  }

  // check existing
  const existingProduct = await prisma.product.findUnique({
    where: { id: data.productId },
  });
  if (!existingProduct) {
    throw new AppError(404, "Product Not Found");
  }

  const { productId, stock, ...variantData } = data;

  return prisma.productVariant.create({
    data: {
      ...variantData,
      stockQuantity: stock,
      product: {
        connect: {
          id: productId,
        },
      },
    },
  });
}

//Update
export async function updateVariant(
  id: string,
  data: UpdateProductVariantData,
) {
  const existingVariant = await prisma.productVariant.findUnique({
    where: { id },
  });
  if (!existingVariant) {
    throw new AppError(404, "Variant not found");
  }

  if (data.productId) {
    const existingProduct = await prisma.product.findUnique({
      where: { id: data.productId },
    });
    if (!existingProduct) {
      throw new AppError(404, "Product not found");
    }
  }
  //check if sku duplicate
  if (data.sku && data.sku !== existingVariant.sku) {
    const skuExists = await prisma.productVariant.findUnique({
      where: { sku: data.sku },
    });
    if (skuExists) {
      throw new AppError(409, "Variant with this sku already exists");
    }
  }
  const { productId, stock, expectedStock, ...variantData } = data;
  return prisma.productVariant.update({
    where: { id, stockQuantity: expectedStock },
    data: {
      ...variantData,
      ...(stock !== undefined && {
        stockQuantity: stock,
      }),
      ...(productId && {
        product: {
          connect: {
            id: productId,
          },
        },
      }),
    },
  });
}
