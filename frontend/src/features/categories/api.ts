import { apiRequest } from "../../lib/api-client";
import type {
  ApiResponse,
  Category,
  CategoryInput,
  CategoryTreeNode,
} from "./types";

export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const response = await apiRequest<ApiResponse<CategoryTreeNode[]>>(
    "/categories/tree",
  );
  return response.data;
}

export async function getCategories(withCounts = false): Promise<Category[]> {
  const response = await apiRequest<ApiResponse<Category[]>>(withCounts ? "/categories/admin/all" : "/categories");
  return response.data;
}

export async function getCategoryById(id: string): Promise<Category> {
  const response = await apiRequest<ApiResponse<Category>>(`/categories/${id}`);
  return response.data;
}

export async function createCategory(data: CategoryInput): Promise<Category> {
  const response = await apiRequest<ApiResponse<Category>>("/categories", {
    method: "POST",
    body: data,
  });
  return response.data;
}

export async function updateCategory(
  id: string,
  data: Partial<CategoryInput>,
): Promise<Category> {
  const response = await apiRequest<ApiResponse<Category>>(
    `/categories/${id}`,
    {
      method: "PUT",
      body: data,
    },
  );
  return response.data;
}

export async function deleteCategory(id: string): Promise<Category> {
  const response = await apiRequest<ApiResponse<Category>>(
    `/categories/${id}`,
    {
      method: "DELETE",
    },
  );
  return response.data;
}
