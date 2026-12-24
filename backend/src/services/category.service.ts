import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";
import { CategoryCreateInput } from "../generated/prisma/models.js";

//Read
export async function getCategories(withCounts: boolean) {
  return prisma.category.findMany({
    include: withCounts ? { _count: { select: { products: true } } } : undefined,
    orderBy: {
      name: "asc",
    },
  });
}

export async function getCategoryTree() {
  return prisma.category.findMany({
    where: { parentId: null }, // Roots have no parent
    include: { children: true },
  });
}

export async function getCategoryById(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
  });
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND");
  }
  return category;
}
//Create
export async function createCategory(data: CategoryCreateInput) {
  const existingCategory = await prisma.category.findUnique({
    where: { slug: data.slug },
  });
  if (existingCategory) {
    throw new AppError(409, "A category with this slug already exists");
  }
  return prisma.category.create({
    data,
  });
}

//Update
export async function updateCategory(
  id: string,
  data: Partial<CategoryCreateInput>,
) {
  const existingCategory = await prisma.category.findUnique({
    where: { id },
  });
  if (!existingCategory) {
    throw new AppError(404, "CATEGORY_NOT_FOUND");
  }

  if (data.slug && data.slug !== existingCategory.slug) {
    const slugExists = await prisma.category.findUnique({
      where: { slug: data.slug },
    });
    if (slugExists) {
      throw new AppError(409, "A category with this slug already exists");
    }
  }

  return prisma.category.update({
    where: { id },
    data,
  });
}

//Delete
export async function deleteCategory(id: string) {
  const existingCategory = await prisma.category.findUnique({
    where: { id },
  });
  if (!existingCategory) {
    throw new AppError(404, "CATEGORY_NOT_FOUND");
  }

  return prisma.category.delete({
    where: { id },
  });
}
