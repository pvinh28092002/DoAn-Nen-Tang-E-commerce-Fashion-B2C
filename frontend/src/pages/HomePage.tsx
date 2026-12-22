import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getActiveProducts } from "../features/products/api";
import ProductCard from "../features/products/components/ProductCard";
import type { Product } from "../features/products/types";

const heroImage = "https://ik.imagekit.io/iyotchmkf/Firefly.jpg";

export default function HomePage() {
  const { t, lang } = useLanguage();
  const [failed, setFailed] = useState(false);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadNewArrivals() {
      try {
        const result = await getActiveProducts({
          page: 1,
          pageSize: 4,
          sort: "newest",
        });
        if (isActive) {
          setNewArrivals(result.items);
        }
      } catch {
        if (isActive) setFailed(true);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadNewArrivals();

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <div>
      <section className="hero-banner relative flex min-h-[65svh] md:min-h-[80svh] items-end justify-center overflow-hidden">
        <img
          src={heroImage}
          alt={t.home.heroAlt}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-top"
        />

        {/* Gradient overlay so white text is readable */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-linear-to-t from-black/60 via-black/40 to-transparent"
        />

        <div className="relative z-20 mx-auto w-full max-w-4xl px-6 pb-14 pt-32 text-center text-white sm:px-10 sm:pb-20">
          <h1 className="font-display text-4xl font-medium leading-tight tracking-[-0.04em] sm:text-5xl md:text-6xl">
            {t.home.heroQuote}
          </h1>
          <Link
            to="/products"
            className="mt-7 inline-flex min-h-12 items-center justify-center border border-white/80 px-7 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {t.home.discoverMore}
          </Link>
        </div>
      </section>

      {failed && <p role="alert" className="p-8 text-center">
        {lang === "vi" ? "Không tải được sản phẩm mới." : "New arrivals unavailable."}{" "}
        <button className="underline" onClick={() => location.reload()}>{lang === "vi" ? "Thử lại" : "Retry"}</button>
      </p>}
      {(isLoading || newArrivals.length > 0) && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                {t.home.justLanded}
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] md:text-3xl">
                {t.home.newArrivals}
              </h2>
            </div>

            <Link
              to="/products?sort=newest"
              className="text-sm font-medium underline underline-offset-4 transition hover:text-neutral-500"
            >
              {t.home.viewAll}
            </Link>
          </div>

          {isLoading ? (
            <div
              className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6"
              aria-label={t.common.loading}
            >
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index}>
                  <div className="aspect-[4/5] animate-pulse bg-neutral-100" />
                  <div className="mt-4 h-3 w-1/3 animate-pulse bg-neutral-100" />
                  <div className="mt-3 h-4 w-2/3 animate-pulse bg-neutral-100" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
