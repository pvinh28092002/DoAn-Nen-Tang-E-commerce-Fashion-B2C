import { useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../../../context/LanguageContext";
import type { Product } from "../types";
import { productImageUrl, getProductThumbnail, getProductPrice, formatPrice } from "../utils";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { t } = useLanguage();
  const imageThumbnailUrl = getProductThumbnail(product);
  const [failedUrl, setFailedUrl] = useState<string>();
  const price = getProductPrice(product);

  return (
    <article className="group w-full">
      <Link to={`/products/${product.id}`} className="block w-full">
        <div className="aspect-product w-full overflow-hidden bg-neutral-100">
          {imageThumbnailUrl && failedUrl !== imageThumbnailUrl ? (
            <img
              src={productImageUrl(imageThumbnailUrl, 900)}
              alt=""
              loading="lazy"
              onError={() => setFailedUrl(imageThumbnailUrl)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <div className="text-center">
                <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">
                  VINH.
                </span>
                <p className="mt-3 text-sm text-neutral-500">
                  {t.plp.imageComingSoon}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="pt-3">
          <h2 className="line-clamp-2 text-sm md:text-base font-medium tracking-tight text-ink">
            {product.name}
          </h2>
          <p className="mt-1 text-sm tabular-nums text-muted">
            {price !== null ? formatPrice(price) : t.plp.currentlyUnavailable}
          </p>
        </div>
      </Link>
    </article>
  );
}
