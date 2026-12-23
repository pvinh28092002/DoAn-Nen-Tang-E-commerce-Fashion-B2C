import { useLanguage } from "../../../context/LanguageContext";
import { formatPrice } from "../../../lib/format-price";
import ItemThumbnail from "../../products/components/ItemThumbnail";
import type { OrderItem } from "../types";

export default function OrderItems({ items }: { items: OrderItem[] }) {
  const { t } = useLanguage();
  return (
    <ul className="divide-y divide-line">
      {items.map(item => (
        <li key={item.id} className="flex items-center gap-3 py-4 text-sm sm:gap-5">
          <ItemThumbnail item={item} className="w-16 sm:w-20" />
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
