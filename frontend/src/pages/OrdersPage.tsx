import OrderItems from "../features/orders/components/OrderItems";
import PaymentAction from "../features/orders/components/PaymentAction";
import { bankState, canCancel } from "../features/orders/status-rules";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { cancelOrder, getOrders } from "../features/orders/api";
import type { Order, OrderStatus } from "../features/orders/types";
import { formatPrice } from "../lib/format-price";

const statusBadgeStyles: Record<OrderStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  PROCESSING: "border-blue-200 bg-blue-50 text-blue-800",
  SHIPPED: "border-indigo-200 bg-indigo-50 text-indigo-800",
  DELIVERED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CANCELLED: "border-neutral-200 bg-neutral-100 text-neutral-600",
};

export default function OrdersPage() {
  const { t, dateLocale } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function loadOrders() {
      try {
        setIsLoading(true);
        setError(null);
        const data = await getOrders();
        if (isActive) {
          setOrders(data);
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

    void loadOrders();

    return () => {
      isActive = false;
    };
  }, [refreshKey]);

  async function handleCancelOrder(orderId: string) {
    if (!window.confirm(t.orders.cancelConfirm)) {
      return;
    }

    try {
      setCancellingId(orderId);
      setCancelError(null);
      const updatedOrder = await cancelOrder(orderId);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? updatedOrder : order)),
      );
    } catch (err: unknown) {
      setCancelError(
        err instanceof Error ? err.message : t.orders.cancelError,
      );
    } finally {
      setCancellingId(null);
    }
  }

  const displayError =
    error === "__FALLBACK__" ? t.orders.loadErrorFallback : error;

  return (
    <section className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">
      <div className="mb-10 border-b border-neutral-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          {t.orders.accountEyebrow}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
          {t.orders.title}
        </h1>
      </div>

      {cancelError && (
        <div
          role="alert"
          className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {cancelError}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4" aria-label={t.common.loading}>
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse border border-neutral-200 p-6"
            >
              <div className="h-4 w-1/3 bg-neutral-100" />
              <div className="mt-4 h-3 w-1/2 bg-neutral-100" />
              <div className="mt-4 h-16 w-full bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : displayError ? (
        <div className="border border-red-200 bg-red-50 px-6 py-8">
          <h2 className="font-medium text-red-900">
            {t.orders.loadErrorTitle}
          </h2>
          <p className="mt-2 text-sm text-red-700">{displayError}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((count) => count + 1)}
            className="mt-5 border border-red-300 px-5 py-2 text-sm font-medium text-red-900 hover:bg-red-100"
          >
            {t.common.tryAgain}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="font-display text-2xl font-semibold">
            {t.orders.emptyTitle}
          </h2>
          <p className="mt-3 text-sm text-neutral-500">{t.orders.emptyDesc}</p>
          <Link
            to="/products"
            className="mt-7 inline-block bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
          >
            {t.orders.exploreProducts}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const orderDate = new Date(order.createdAt).toLocaleString(
              dateLocale,
              {
                dateStyle: "medium",
                timeStyle: "short",
              },
            );
            const bank = bankState(order);
            const paymentMethodLabel = order.payment?.method
              ? t.status.paymentMethod[order.payment.method]
              : t.orders.paymentUnavailable;

            return (
              <article
                key={order.id}
                className="border-t border-line py-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                  <div>
                    <p className="text-sm font-medium">
                      {t.orders.orderNumber(order.id)}
                    </p>
                    <p className="mt-1 text-sm text-neutral-500">{orderDate}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`border px-2.5 py-1 text-xs font-medium ${statusBadgeStyles[order.status]}`}
                    >
                      {t.orders.orderStatusLabel} · {t.status.order[order.status]}
                    </span>
                    <span className="text-base font-semibold">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <OrderItems items={order.items} />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-4 text-sm">
                  <p className="text-neutral-500">
                    {paymentMethodLabel} · {t.orders.paymentLabel}:{" "}
                    <span className="font-medium text-ink">
                      {bank ? t.bank[bank] : t.status.payment[order.paymentStatus]}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    {bank && !cancellingId && <PaymentAction id={order.id} status={bank} />}
                    {canCancel(order) && bank !== "PROCESSING" && (
                      <button
                        type="button"
                        disabled={!!cancellingId}
                        onClick={() => void handleCancelOrder(order.id)}
                        className="border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {cancellingId === order.id
                          ? t.orders.cancelling
                          : t.orders.cancelOrder}
                      </button>
                    )}

                    <Link
                      to={`/orders/${order.id}`}
                      className="border border-ink px-4 py-2 text-sm font-medium text-ink transition hover:bg-ink hover:text-white"
                    >
                      {t.orders.viewDetails}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
