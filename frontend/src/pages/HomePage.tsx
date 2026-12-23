import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getActiveProducts } from "../features/products/api";
import ProductCard from "../features/products/components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { getCategories } from "../features/categories/api";
import type { Category } from "../features/categories/types";
import {
  getProductThumbnail,
  productImageUrl,
} from "../features/products/utils";
import type { Product } from "../features/products/types";

const heroImage = "https://ik.imagekit.io/iyotchmkf/Firefly.jpg";

const featured = ["tops", "bottoms", "accessories", "outerwear"] as const;
const bannerImage =
  import.meta.env.VITE_HOME_BANNER_URL ||
  "https://ik.imagekit.io/iyotchmkf/daniil-onischenko-z6_Fh0uyY7o-unsplash.jpg?updatedAt=1795609775400";

export default function HomePage() {
  const { t, lang } = useLanguage();
  const { isAuthenticated, loading, sessionError } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const register = !isAuthenticated && !sessionError;
  const cards = featured.flatMap((slug) => {
    const category = categories.find(
      (item) => item.slug.toLowerCase() === slug,
    );
    if (!category) return [];
    const product = newArrivals.find((item) => item.categoryId === category.id);
    const image =
      category.coverImage || (product && getProductThumbnail(product));
    return [{ id: category.id, title: t.home[slug], image }];
  });
  const [failed, setFailed] = useState(false);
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
    void getCategories()
      .then((data) => {
        if (isActive) setCategories(data);
      })
      .catch(() => {
        if (isActive) setCategories([]);
      });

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
            ""{t.home.heroQuote}""
          </h1>
          <Link
            to="/products"
            className="mt-7 inline-flex min-h-12 items-center justify-center border border-white/80 px-7 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {t.home.discoverMore}
          </Link>
        </div>
      </section>

      {failed && (
        <p role="alert" className="p-8 text-center">
          {lang === "vi"
            ? "Không tải được sản phẩm mới."
            : "New arrivals unavailable."}{" "}
          <button className="underline" onClick={() => location.reload()}>
            {lang === "vi" ? "Thử lại" : "Retry"}
          </button>
        </p>
      )}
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
                  <div className="aspect-product animate-pulse bg-neutral-100" />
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

      {cards.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 md:px-8 md:pb-24">
          <h2 className="mb-8 font-display text-2xl font-semibold tracking-tight md:text-3xl">
            {t.home.categories}
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {cards.map(({ id, title, image }) => (
              <Link
                key={id}
                to={`/products?categoryId=${encodeURIComponent(id)}`}
                className="group"
              >
                <div className="relative grid aspect-product place-items-center overflow-hidden bg-surface">
                  <span
                    aria-hidden="true"
                    className="font-display text-sm tracking-widest text-muted"
                  >
                    VINH.
                  </span>
                  {image && (
                    <img
                      alt=""
                      loading="lazy"
                      src={productImageUrl(image, 800)}
                      className="absolute inset-0 size-full bg-surface object-cover"
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  )}
                </div>
                <span className="mt-3 block font-display font-medium underline-offset-4 group-hover:underline md:text-lg">
                  {title}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="grid bg-surface md:grid-cols-[3fr_2fr]">
        <div className="relative grid min-h-64 place-items-center md:min-h-[clamp(24rem,34vw,40rem)]">
          <span
            aria-hidden="true"
            className="font-display text-5xl font-semibold tracking-tighter text-muted"
          >
            VINH.
          </span>
          <img
            src={bannerImage}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full bg-surface object-cover object-top"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        </div>
        <div className="self-center px-gutter py-12 md:py-16">
          <h2 className="font-display text-3xl font-medium tracking-tight lg:text-5xl">
            {t.home.cta}
          </h2>
          <p className="mt-4 text-sm text-muted md:text-base">
            {t.home.support}
          </p>
          <div className="mt-7 min-h-12">
            {!loading && (
              <Link
                className="inline-block bg-ink px-7 py-3.5 text-sm text-white hover:bg-brand"
                to={register ? "/register" : "/products"}
              >
                {register ? t.home.register : t.home.shop}
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
