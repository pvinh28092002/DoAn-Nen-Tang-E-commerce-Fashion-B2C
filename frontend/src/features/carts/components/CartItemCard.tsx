import { productImageUrl } from "../../products/utils";
// src/features/cart/components/CartItemCard.tsx
import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import { formatPrice } from "../../../lib/format-price";
import { deleteCartItem, updateCartItem } from "../api";
import type { CartItem } from "../types";

interface CartItemCardProps {
  item: CartItem;
  onPendingChange: (delta: number) => void;
  onRemoveSuccess: (itemId: string) => void;
  onQuantityChangeSuccess: (itemId: string, newQuantity: number) => void;
}

export default function CartItemCard({
  item,
  onPendingChange,
  onRemoveSuccess,
  onQuantityChangeSuccess,
}: CartItemCardProps) {
  const { t } = useLanguage();
  const { variant, quantity } = item;
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [failed, setFailed] = useState(false);
  const imageUrl = !failed && variant.images[0]
    ? productImageUrl(variant.images[0], 300)
    : null;

  const unitPrice = Number(variant.price);
  const lineTotal = unitPrice * quantity;
  const reachesStockLimit = quantity >= variant.stockQuantity;
  const isUnavailable =
    !variant.isActive ||
    variant.product?.status === "INACTIVE" ||
    variant.product?.status === "ARCHIVED";
  const exceedsAvailableStock = quantity > variant.stockQuantity;

  async function handleRemoveItem() {
    try {
      setIsSubmitting(true);
      onPendingChange(1);
      setError(null);
      await deleteCartItem(variant.id);
      onRemoveSuccess(item.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.cart.removeError);
    } finally {
      setIsSubmitting(false);
      onPendingChange(-1);
    }
  }

  async function handleUpdateItemQuantity(newQuantity: number) {
    if (newQuantity < 1) return;
    try {
      setIsSubmitting(true);
      onPendingChange(1);
      setError(null);
      await updateCartItem({
        variantId: variant.id,
        quantity: newQuantity,
      });
      onQuantityChangeSuccess(item.id, newQuantity);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.cart.updateQtyError);
    } finally {
      setIsSubmitting(false);
      onPendingChange(-1);
    }
  }

  const variantLabel = [variant.color, variant.size].filter(Boolean).join(" / ");

  return (
    <article className="flex gap-4 border-b border-line py-6">
      {/* Image */}
      <div className="aspect-product w-24 shrink-0 self-start md:w-32 overflow-hidden bg-neutral-100">
        {imageUrl ? (
          <img
            src={imageUrl}
            onError={() => setFailed(true)}
            alt={
              variantLabel || variant.product?.name || t.cart.fallbackProduct
            }
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">
              VINH.
            </span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col gap-4 justify-between">
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            <h3 className="font-medium tracking-tight">
              {variant.product?.name ?? t.cart.fallbackProduct}
              {variantLabel ? ` · ${variantLabel}` : ""}
            </h3>
            <p className="mt-1 text-xs text-neutral-500">
              {t.cart.skuLabel(variant.sku)}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              {formatPrice(unitPrice)}
            </p>
          </div>

          <p className="text-sm font-medium">{formatPrice(lineTotal)}</p>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Quantity stepper */}
            <div className="inline-flex items-center border border-neutral-300">
              <button
                type="button"
                aria-label={t.pdp.decreaseQuantity}
                disabled={quantity <= 1 || isSubmitting || isUnavailable}
                className="h-11 w-11 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                onClick={() => {
                  void handleUpdateItemQuantity(quantity - 1);
                }}
              >
                −
              </button>

              <input
                type="number"
                aria-label={t.orders.quantityLabel(quantity)}
                value={quantity}
                readOnly
                className="h-11 w-12 border-x border-neutral-300 text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />

              <button
                type="button"
                aria-label={t.pdp.increaseQuantity}
                className="h-11 w-11 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                onClick={() => {
                  void handleUpdateItemQuantity(quantity + 1);
                }}
                disabled={reachesStockLimit || isSubmitting || isUnavailable}
              >
                +
              </button>
            </div>

            <button
              type="button"
              aria-label={`${t.common.remove} · ${variant.product?.name ?? variant.sku}`}
              className="grid size-11 place-items-center text-muted hover:bg-surface hover:text-ink"
              onClick={() => void handleRemoveItem()}
              disabled={isSubmitting}
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
              </svg>
            </button>
          </div>

          {isUnavailable && (
            <p className="mt-2 text-xs text-red-600">
              {t.cart.itemUnavailable}
            </p>
          )}

          {!isUnavailable && exceedsAvailableStock && (
            <p className="mt-2 text-xs text-red-600">{t.cart.exceedsStock}</p>
          )}
          {!isUnavailable && !exceedsAvailableStock && reachesStockLimit && (
            <p className="mt-2 text-xs text-red-600">
              {t.cart.maxStockReached}
            </p>
          )}

          {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
      </div>
    </article>
  );
}
