import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getProductById } from "../features/products/api";
import PdpDetail from "../features/products/components/PdpDescription";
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

  const displayError =
    error === "__FALLBACK__" ? t.pdp.loadErrorFallback : error;

  if (isLoading) {
    return (
      <section className="catalog-frame py-6" aria-busy="true" aria-label={t.common.loading}>
        <div className="mb-8 h-4 w-48 animate-pulse bg-neutral-100" />
        <div className="grid grid-cols-1 gap-7 md:grid-cols-[3fr_2fr] lg:gap-10 animate-pulse">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="aspect-product bg-neutral-100" />
            <div className="hidden aspect-product bg-neutral-100 lg:block" />
          </div>
          <div className="space-y-4">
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
      <section className="catalog-frame py-10">
        <div role="alert" className="border border-red-200 bg-red-50 px-6 py-8">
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
          className="mt-6 inline-block border border-ink px-6 py-2.5 text-sm font-medium text-ink transition hover:bg-ink hover:text-white"
        >
          {t.pdp.backToProducts}
        </Link>
      </section>
    );
  }

  return (
    <section className="catalog-frame py-6">
      {/* Breadcrumb */}
      <nav
        aria-label={t.nav.shop}
        className="mb-5 text-xs text-neutral-500"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="transition hover:text-ink">
              {t.nav.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/products" className="transition hover:text-ink">
              {t.plp.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-ink" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <PdpDetail key={product.id} product={product} />

      {/* Full-Width Related Products */}
      <RelatedProducts
        currentProductId={product.id}
        categoryId={product.categoryId}
      />
    </section>
  );
}
