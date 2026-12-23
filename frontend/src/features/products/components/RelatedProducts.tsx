import { useEffect, useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import { getActiveProducts } from "../api";
import type { Product } from "../types";
import ProductCard from "./ProductCard";

interface RelatedProductsProps {
  currentProductId: string;
  categoryId: string;
}

const RELATED_LIMIT = 4;

export default function RelatedProducts({
  currentProductId,
  categoryId,
}: RelatedProductsProps) {
  const { t } = useLanguage();
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadRelated() {
      try {
        setIsLoading(true);

        const response = await getActiveProducts({
          page: 1,
          pageSize: RELATED_LIMIT + 1,
          categoryId,
          sort: "newest",
        });
        if (!isActive) return;
        const primary = response.items.filter(
          (item) => item.id !== currentProductId,
        );
        const collected: Product[] = primary.slice(0, RELATED_LIMIT);

        if (collected.length < RELATED_LIMIT) {
          const { items: fallbackPool } = await getActiveProducts({
            page: 1,
            pageSize: 8,
            sort: "newest",
          });

          const seen = new Set(collected.map((item) => item.id));
          seen.add(currentProductId);

          for (const candidate of fallbackPool) {
            if (collected.length >= RELATED_LIMIT) break;
            if (!seen.has(candidate.id)) {
              seen.add(candidate.id);
              collected.push(candidate);
            }
          }
        }

        if (isActive) {
          setRelatedProducts(collected);
        }
      } catch {
        if (isActive) {
          setRelatedProducts([]);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadRelated();

    return () => {
      isActive = false;
    };
  }, [currentProductId, categoryId]);

  if (!isLoading && relatedProducts.length === 0) {
    return null;
  }

  return (
    <section className="mt-14 border-t border-line pt-8 pb-12">
      <h2 className="mb-6 font-display text-xl font-semibold tracking-tight text-ink md:text-2xl">
        {t.pdp.relatedProducts}
      </h2>

      {isLoading ? (
        <div
          className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10"
          aria-label={t.common.loading}
        >
          {Array.from({ length: RELATED_LIMIT }, (_, index) => (
            <div key={index}>
              <div className="aspect-product animate-pulse bg-neutral-100" />
              <div className="mt-3 h-4 w-2/3 animate-pulse bg-neutral-100" />
              <div className="mt-2 h-3 w-1/3 animate-pulse bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
          {relatedProducts.map((related) => (
            <ProductCard key={related.id} product={related} />
          ))}
        </div>
      )}
    </section>
  );
}
