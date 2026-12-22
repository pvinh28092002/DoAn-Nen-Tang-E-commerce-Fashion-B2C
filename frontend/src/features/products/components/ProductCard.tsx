import { useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../../../context/LanguageContext";
import type { Product } from "../types";
import { getProductThumbnail, getProductPrice, formatPrice } from "../utils";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { t } = useLanguage();
  const imageThumbnailUrl = getProductThumbnail(product);
  const [imageFailed, setImageFailed] = useState(false);

  const showImage = imageThumbnailUrl !== null && !imageFailed;
  const price = getProductPrice(product);

  // Add ImageKit transformations before the image path.
  const optimizedImageUrl = imageThumbnailUrl
    ? `${imageThumbnailUrl}?tr=w-900,q-80,f-auto`
    : null;

  return (
    <article className="group w-full">
      <Link to={`/products/${product.id}`} className="block w-full">
        <div className="aspect-[4/5] w-full overflow-hidden bg-neutral-100">
          {showImage && optimizedImageUrl ? (
            <img
              src={optimizedImageUrl}
              alt={product.name}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
          <h2 className="line-clamp-2 text-sm font-medium tracking-tight text-[#20201e]">
            {product.name}
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            {price !== null ? formatPrice(price) : t.plp.currentlyUnavailable}
          </p>
        </div>
      </Link>
    </article>
  );
}
