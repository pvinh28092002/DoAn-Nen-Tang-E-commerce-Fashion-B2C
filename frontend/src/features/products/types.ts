export type ProductStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type ProductSort =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "name"
  | "name_desc";

export interface StoreProductsQuery {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: string;
  sizes?: string[];
  colors?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
}

export interface ProductFilterOptions {
  sizes: string[];
  colors: string[];
}

export interface AdminProductsQuery {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: string;
  status?: ProductStatus;
}

export type InventoryItem = Pick<ProductVariant, "id" | "sku" | "color" | "size" | "stockQuantity" | "isActive" | "images"> & {
  product: Pick<Product, "id" | "name" | "coverImage" | "status">;
};

export interface PaginatedProducts {
  items: Product[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  availableFilters?: ProductFilterOptions;
}

export interface ProductVariant {
  id: string;
  productId: string;
  isActive: boolean;
  size: string | null;
  color: string | null;
  price: string;
  sku: string;
  stockQuantity: number;
  images: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  coverImage: string | null;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
}

/** Payload accepted by POST /products. */
export interface CreateProductInput {
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  status?: ProductStatus;
}

/** Payload accepted by PUT /products/:id. */
export type UpdateProductInput = Partial<CreateProductInput> & { coverImage?: string | null };

/** API accepts `stock`; responses expose the database field `stockQuantity`. */
export interface CreateProductVariantInput {
  productId: string;
  price: number;
  stock: number;
  sku: string;
  size?: string;
  color?: string;
  images?: string[];
}

/** Payload accepted by PUT /product-variants/:id. */
export type UpdateProductVariantInput = Partial<
  Omit<CreateProductVariantInput, "productId" | "size" | "color">
> & { isActive?: boolean; size?: string | null; color?: string | null; expectedStock?: number };

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}
