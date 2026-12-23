import { useState } from "react";
import type { CartItem } from "../../carts/types";
import type { OrderItem } from "../../orders/types";
import { getProductImages, productImageUrl } from "../utils";

export default function ItemThumbnail({ item, className }: { item: CartItem | OrderItem; className: string }) {
  const [index, setIndex] = useState(0);
  const snapshots = "productName" in item ? [item.variantImage ?? "", item.productImage ?? ""] : [];
  const images = getProductImages(item.variant?.product?.variants ?? [], {
    images: [...snapshots, ...(item.variant?.images ?? [])],
  });
  const url = images[index];
  return (
    <div className={`relative grid aspect-product shrink-0 place-items-center overflow-hidden bg-surface ${className}`}>
      {url ? <img key={url} src={productImageUrl(url, 300)} alt="" loading="lazy"
        onError={() => setIndex(index + 1)} className="absolute inset-0 size-full object-cover" />
        : <span aria-hidden="true" className="text-xs text-muted">VINH.</span>}
    </div>
  );
}
