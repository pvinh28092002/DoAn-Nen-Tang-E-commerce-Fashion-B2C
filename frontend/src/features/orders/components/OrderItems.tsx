import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import { formatPrice } from "../../../lib/format-price";
import { productImageUrl } from "../../products/utils";
import type { OrderItem } from "../types";

function Thumbnail({ item }: { item: OrderItem }) {
  const [index, setIndex] = useState(0);
  const images = [...new Set([
    item.variantImage, item.productImage, ...(item.variant?.images ?? []),
    ...(item.variant?.product.variants.flatMap(v => v.images) ?? []),
  ].filter(Boolean))];
  const url = images[index];
  return (
    <div className="relative grid aspect-product w-16 shrink-0 place-items-center overflow-hidden bg-surface sm:w-20">
      {url ? <img key={url} src={productImageUrl(url, 200)} alt="" loading="lazy"
        onError={() => setIndex(index + 1)} className="absolute inset-0 size-full object-cover" />
        : <span aria-hidden="true" className="text-xs text-muted">VINH.</span>}
    </div>
  );
}

export default function OrderItems({ items }: { items: OrderItem[] }) {
  const { t } = useLanguage();
  return (
    <ul className="divide-y divide-line">
      {items.map(item => (
        <li key={item.id} className="flex items-center gap-3 py-4 text-sm sm:gap-5">
          <Thumbnail item={item} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{item.productName}</p>
            <p className="mt-1 text-xs text-muted">
              {item.size && t.orders.sizeLabel(item.size)}
              {item.size && item.color && " · "}
              {item.color && t.orders.colorLabel(item.color)}
            </p>
            <p className="mt-1 text-xs text-muted">{t.orders.quantityLabel(item.quantity)}</p>
          </div>
          <p className="font-medium tabular-nums">{formatPrice(Number(item.price) * item.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}
