import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProductById } from "../features/products/api";
import type { Product } from "../features/products/types";
import PdpDetail from "../features/products/components/PdpDescription.tsx";

export default function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const [product, setProduct] = useState<Product>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!productId) return;
    const id = productId;
    let isActive = true;

    async function loadProduct() {
      try {
        setIsLoading(true);
        setError(null);

        const result = await getProductById(id);

        if (isActive) setProduct(result);
      } catch (err: unknown) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading the product.",
          );
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void loadProduct();

    return () => {
      isActive = false;
    };
  }, [productId, refreshKey]);

  const productImages = (
    product?.variants
      .flatMap((variant) => variant.images)
      .filter((url) => url.trim().length > 0) ?? []
  );

  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12 animate-pulse">
          <div className="aspect-[3/4] bg-neutral-100" />
          <div className="space-y-4 py-4">
            <div className="h-7 w-2/3 bg-neutral-100" />
            <div className="h-4 w-full bg-neutral-100" />
            <div className="h-5 w-1/4 bg-neutral-100" />
            <div className="mt-6 h-12 w-44 bg-neutral-100" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        <div className="border border-red-200 bg-red-50 px-6 py-8">
          <h2 className="font-medium text-red-900">Unable to load product</h2>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((count) => count + 1)}
            className="mt-5 border border-red-300 px-5 py-2 text-sm font-medium text-red-900 hover:bg-red-100"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="mx-auto max-w-7xl px-5 py-16 text-center md:px-8">
        <h1 className="font-display text-2xl font-semibold">Product not found</h1>
        <Link
          to="/products"
          className="mt-6 inline-block border border-[#20201e] px-6 py-2.5 text-sm font-medium text-[#20201e] transition hover:bg-[#20201e] hover:text-white"
        >
          Back to products
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <Link
        to="/products"
        className="mb-8 inline-block text-sm text-neutral-500 transition hover:text-black"
      >
        ← Back to products
      </Link>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        {/* LEFT: images */}
        <div className="space-y-4">
          {productImages.length > 0 ? (
            productImages.map((imageUrl, index) => (
              <div
                key={index}
                className="aspect-[3/4] overflow-hidden bg-neutral-100"
              >
                <img
                  src={`${imageUrl}?tr=w-900,q-80,f-auto`}
                  alt={`${product.name} image ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))
          ) : (
            <div className="flex aspect-[3/4] items-center justify-center bg-neutral-100 p-6">
              <div className="text-center">
                <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">
                  VINH.
                </span>
                <p className="mt-3 text-sm text-neutral-500">
                  Product image coming soon
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: product info */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <PdpDetail key={product.id} product={product} />
        </div>
      </div>
    </section>
  );
}
