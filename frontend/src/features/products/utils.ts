import type { Product, ProductVariant } from "./types";

export function getProductThumbnail(product: Product): string | null {
  const images = getProductImages(product.variants.filter(variant => variant.isActive));
  return product.coverImage && images.includes(product.coverImage)
    ? product.coverImage
    : images[0] ?? null;
}

type VariantImages = Pick<ProductVariant, "images">;

export function getProductImages(variants: VariantImages[], selected?: VariantImages): string[] {
  const urls = [...(selected?.images ?? []), ...variants.flatMap(v => v.images)];
  return [...new Set(urls.map(url => url.trim()).filter(Boolean))];
}

export function productImageUrl(url: string, width: number) {
  return url.startsWith("https://ik.imagekit.io/") && !/[?#]/.test(url)
    ? `${url}?tr=w-${width},q-85,f-auto`
    : url;
}

export function getProductPrice(product: Product): number | null {
  const prices = product.variants
    .filter((variant) => variant.isActive && variant.stockQuantity > 0)
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price >= 0);

  return prices.length > 0 ? Math.min(...prices) : null;
}

export function formatPrice(value: string | number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value));
}
