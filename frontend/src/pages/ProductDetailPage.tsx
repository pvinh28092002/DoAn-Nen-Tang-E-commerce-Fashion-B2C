import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getProductById } from "../features/products/api";
import PdpDetail from "../features/products/components/PdpDescription";
import ProductImageGallery from "../features/products/components/ProductImageGallery";
import RelatedProducts from "../features/products/components/RelatedProducts";
import type { Product } from "../features/products/types";

export default function ProductDetailPage() {
  const { t } = useLanguage();
  const { productId } = useParams<{ productId: string }>();
  const [product, setProduct] = useState<Product>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [productId]);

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
          setError(err instanceof Error ? err.message : "__FALLBACK__");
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

  const productImages = useMemo(
    () =>
      Array.from(
        new Set(
          product?.variants
            .flatMap((variant) => variant.images)
            .map((url) => url.trim())
            .filter((url) => url.length > 0) ?? [],
        ),
      ),
    [product],
  );

  const displayError =
    error === "__FALLBACK__" ? t.pdp.loadErrorFallback : error;

  if (isLoading) {
    return (
      <section className="w-full px-5 py-8 md:px-8 md:py-10 lg:px-10">
        <div className="mb-8 h-4 w-48 animate-pulse bg-neutral-100" />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-6 animate-pulse">
          <div className="grid grid-cols-1 gap-3 md:col-span-7 md:grid-cols-2 lg:col-span-8 lg:gap-4">
            <div className="aspect-[3/4] bg-neutral-100" />
            <div className="hidden aspect-[3/4] bg-neutral-100 md:block" />
          </div>
          <div className="space-y-4 md:col-span-5 lg:col-span-4">
            <div className="h-8 w-3/4 bg-neutral-100" />
            <div className="h-5 w-1/3 bg-neutral-100" />
            <div className="h-10 w-full bg-neutral-100" />
            <div className="h-12 w-full bg-neutral-100" />
          </div>
        </div>
      </section>
    );
  }

  if (displayError) {
    return (
      <section className="w-full px-5 py-10 md:px-8 md:py-14 lg:px-10">
        <div className="border border-red-200 bg-red-50 px-6 py-8">
          <h2 className="font-medium text-red-900">{t.pdp.unableToLoad}</h2>
          <p className="mt-2 text-sm text-red-700">{displayError}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((count) => count + 1)}
            className="mt-5 border border-red-300 px-5 py-2 text-sm font-medium text-red-900 hover:bg-red-100"
          >
            {t.common.tryAgain}
          </button>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="w-full px-5 py-16 text-center md:px-8 lg:px-10">
        <h1 className="font-display text-2xl font-semibold">
          {t.pdp.notFound}
        </h1>
        <Link
          to="/products"
          className="mt-6 inline-block border border-[#20201e] px-6 py-2.5 text-sm font-medium text-[#20201e] transition hover:bg-[#20201e] hover:text-white"
        >
          {t.pdp.backToProducts}
        </Link>
      </section>
    );
  }

  return (
    <section className="w-full px-5 py-8 md:px-8 md:py-10 lg:px-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 border-b border-neutral-100 pb-4 text-xs text-neutral-500"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="transition hover:text-[#20201e]">
              {t.nav.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/products" className="transition hover:text-[#20201e]">
              {t.plp.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[#20201e]" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Main Two-Column PDP Layout */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-6">
        {/* LEFT: Product Image Gallery (~67% on desktop) */}
        <div className="min-w-0 md:col-span-7 lg:col-span-8">
          <ProductImageGallery
            key={product.id}
            images={productImages}
            productName={product.name}
          />
        </div>

        {/* RIGHT: Sticky Product Information & Purchase Panel (~33% on desktop) */}
        <div className="min-w-0 md:sticky md:top-24 md:col-span-5 md:self-start lg:col-span-4">
          <PdpDetail key={product.id} product={product} />
        </div>
      </div>

      {/* Full-Width Related Products */}
      <RelatedProducts
        currentProductId={product.id}
        categoryId={product.categoryId}
      />
    </section>
  );
}
