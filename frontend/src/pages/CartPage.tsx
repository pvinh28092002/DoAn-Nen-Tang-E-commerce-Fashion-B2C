import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getCurrentCart } from "../features/carts/api";
import type { CartItem } from "../features/carts/types";
import CartItemCard from "../features/carts/components/CartItemCard";
import { formatPrice } from "../lib/format-price";

function CartSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="mb-6 flex h-9 justify-between border-b border-line pb-4">
        <div className="h-4 w-16 bg-surface" />
        <div className="h-4 w-32 bg-surface" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3 lg:gap-10">
        <div className="space-y-2 lg:col-span-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-4 border-b border-line py-6">
              <div className="aspect-product w-24 shrink-0 self-start bg-surface md:w-32" />
              <div className="flex flex-1 flex-col gap-3">
                <div className="h-4 w-2/3 bg-neutral-200" />
                <div className="h-3 w-1/3 bg-neutral-200" />
                <div className="h-4 w-1/4 bg-neutral-200" />
                <div className="mt-auto h-11 w-36 bg-surface" />
              </div>
            </div>
          ))}
        </div>

        <div className="h-64 space-y-5 bg-surface p-6">
          <div className="h-5 w-1/2 bg-neutral-200" />
          <div className="h-4 w-full bg-neutral-200" />
          <div className="h-4 w-full bg-neutral-200" />
          <div className="h-12 w-full bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}

export default function CartPage() {
  const { t } = useLanguage();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [pending, setPending] = useState(0);
  const navigate = useNavigate();

  const handleItemRemoved = (itemId: string) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.id !== itemId));
  };

  const handleQuantityChanged = (itemId: string, newQuantity: number) => {
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item,
      ),
    );
  };

  const subtotal = cartItems.reduce(
    (total, item) => total + Number(item.variant.price) * item.quantity,
    0,
  );

  const itemsCount = cartItems.reduce(
    (count, item) => count + item.quantity,
    0,
  );

  const hasUnavailableItems = cartItems.some(
    (item) =>
      !item.variant.isActive ||
      item.variant.product?.status === "INACTIVE" ||
      item.variant.product?.status === "ARCHIVED" ||
      item.quantity > item.variant.stockQuantity,
  );

  const shippingFee = 1000;
  const total = subtotal + shippingFee;

  useEffect(() => {
    let isActive = true;

    async function loadCart() {
      try {
        setIsLoading(true);
        setError(null);

        const result = await getCurrentCart();

        if (isActive) {
          setCartItems(result);
        }
      } catch (err: unknown) {
        if (isActive) {
          setError(err instanceof Error ? err.message : "__FALLBACK__");
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadCart();

    return () => {
      isActive = false;
    };
  }, [refreshKey]);

  const displayError = error === "__FALLBACK__" ? t.cart.loadError : error;

  return (
    <section className="store-frame py-8 md:py-12">
      <div className="mb-10">
        <h1 className="font-display text-title font-semibold tracking-tight">
          {t.cart.title}
        </h1>
      </div>

      {isLoading ? (
        <CartSkeleton />
      ) : displayError ? (
        <div className="py-16 text-center">
          <p className="text-red-600">{displayError}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((count) => count + 1)}
            className="mt-5 border border-black px-6 py-3 text-sm"
          >
            {t.common.tryAgain}
          </button>
        </div>
      ) : cartItems.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="text-xl font-medium">{t.cart.emptyTitle}</h2>
          <p className="mt-3 text-sm text-neutral-500">{t.cart.emptyDesc}</p>
          <Link
            to="/products"
            className="mt-7 inline-block bg-ink px-8 py-3 text-sm text-white transition hover:bg-neutral-800"
          >
            {t.cart.exploreProducts}
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
            <p className="text-sm text-neutral-500">
              {t.common.itemsCount(itemsCount)}
            </p>
            <Link
              to="/products"
              className="text-sm underline underline-offset-4 hover:text-neutral-500"
            >
              {t.cart.continueShopping}
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-3 lg:gap-10">
            <section className="space-y-2 lg:col-span-2">
              {cartItems.map((item) => (
                <CartItemCard
                  onPendingChange={delta => setPending(count => count + delta)}
                  key={item.id}
                  item={item}
                  onRemoveSuccess={handleItemRemoved}
                  onQuantityChangeSuccess={handleQuantityChanged}
                />
              ))}
            </section>

            <aside className="h-fit bg-surface p-6 tabular-nums lg:sticky lg:top-24">
              <h2 className="mb-6 text-lg font-semibold">
                {t.cart.orderSummary}
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-500">
                    {t.cart.itemsLabel(itemsCount)}
                  </span>
                  <span>{formatPrice(subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500">{t.cart.shippingFee}</span>
                  <span>{formatPrice(shippingFee)}</span>
                </div>

                <div className="border-t border-neutral-200 pt-4">
                  <div className="flex justify-between text-base font-semibold">
                    <span>{t.cart.total}</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/checkout")}
                disabled={pending > 0 || cartItems.length === 0 || hasUnavailableItems}
                className="mt-7 w-full bg-ink px-6 py-4 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.cart.proceedToCheckout}
              </button>

              {hasUnavailableItems && (
                <p className="mt-4 text-center text-xs text-red-600">
                  {t.cart.unavailableCheckoutHint}
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
