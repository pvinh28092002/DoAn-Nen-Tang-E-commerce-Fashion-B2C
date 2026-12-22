import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getOrderById } from "../features/orders/api";
import type { Order } from "../features/orders/types";
import { formatPrice } from "../lib/format-price";

export default function OrderSuccessPage() {
  const { t, dateLocale, lang } = useLanguage();
  const { orderId } = useParams<{ orderId: string }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;

    let isActive = true;

    async function loadOrder() {
      try {
        setIsLoading(true);
        setError(null);

        const result = await getOrderById(orderId!);

        if (isActive) {
          setOrder(result);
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

    void loadOrder();

    return () => {
      isActive = false;
    };
  }, [orderId]);

  const refresh = (
    <button className="mt-4 underline underline-offset-4" onClick={() => window.location.reload()}>
      {lang === "vi" ? "Kiểm tra lại" : "Refresh status"}
    </button>
  );
  const displayError =
    error === "__FALLBACK__" ? t.orders.loadSingleError : error;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-neutral-500">{t.orders.loadingOrder}</p>
      </div>
    );
  }

  if (displayError || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-medium">{t.orders.unableToLoadOrder}</h1>
        <p className="mt-3 text-sm text-neutral-500">
          {displayError || t.orders.orderNotFound}
        </p>
        <div>{refresh}</div>
        <Link
          to="/"
          className="mt-6 inline-block bg-neutral-900 px-6 py-3 text-sm text-white"
        >
          {t.orders.backToHome}
        </Link>
      </div>
    );
  }

  const params = new URLSearchParams(window.location.search);
  const interrupted = params.has("interrupted") || params.get("cancel") === "true" || params.get("status") === "CANCELLED";
  const pending = order.payment?.method === "BANK_TRANSFER" && order.paymentStatus === "PENDING";
  const consistent = order.payment?.status === order.paymentStatus;
  const subtotal = order.items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  const shippingFee = Number(order.totalAmount) - subtotal;

  const orderDate = new Date(order.createdAt).toLocaleString(dateLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const areaLine = [order.ward, order.district, order.city]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {/* Confirmation */}
      <section className="mb-10 text-center">
        <h1 className="text-3xl font-medium tracking-tight">
          {order.status === "PENDING" ? t.orders.successSubtitle : t.status.order[order.status]}
        </h1>
        <p role="status" className="mt-3 text-neutral-700">
          {!consistent ? t.orders.paymentUnavailable : pending && interrupted
            ? (lang === "vi" ? "Thanh toán bị gián đoạn. Chưa xác nhận nhận tiền." : "Checkout interrupted. Payment unconfirmed.")
            : t.orders.paymentStatusLabel + " · " + t.status.payment[order.paymentStatus]}
        </p>
        {(pending || !consistent) && refresh}
        <p className="mt-4 text-sm">
          {t.orders.orderNumberLabel}{" "}
          <span className="font-medium">{order.id}</span>
        </p>

        <p className="mt-1 text-xs text-neutral-400">{orderDate}</p>
      </section>

      {/* Order details */}
      <div className="grid gap-8 md:grid-cols-2">
        {/* Delivery information */}
        <section className="border border-neutral-200 p-6">
          <h2 className="mb-5 text-lg font-medium">{t.orders.deliveryInfo}</h2>

          <div className="space-y-2 text-sm">
            <p className="font-medium">{order.recipient}</p>
            <p className="text-neutral-600">{order.phone}</p>
            <p className="text-neutral-600">{order.address}</p>
            <p className="text-neutral-600">{areaLine}</p>
          </div>
        </section>

        {/* Payment information */}
        <section className="border border-neutral-200 p-6">
          <h2 className="mb-5 text-lg font-medium">{t.orders.paymentInfo}</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">
                {t.orders.paymentMethodLabel}
              </span>
              <span className="font-medium">
                {order.payment?.method
                  ? t.status.paymentMethod[order.payment.method]
                  : t.orders.paymentUnavailable}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">
                {t.orders.paymentStatusLabel}
              </span>
              <span className="font-medium">
                {consistent ? t.status.payment[order.paymentStatus] : t.orders.paymentUnavailable}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">
                {t.orders.orderStatusLabel}
              </span>
              <span className="font-medium">
                {t.status.order[order.status]}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Purchased items */}
      <section className="mt-10">
        <h2 className="mb-5 text-lg font-medium">{t.orders.orderSummary}</h2>

        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-5"
            >
              <div>
                <p className="text-sm font-medium">{item.productName}</p>

                <p className="mt-1 text-xs text-neutral-500">
                  {item.size && t.orders.sizeLabel(item.size)}
                  {item.size && item.color && " · "}
                  {item.color && t.orders.colorLabel(item.color)}
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  {t.orders.quantityLabel(item.quantity)}
                </p>
              </div>

              <p className="shrink-0 text-sm font-medium">
                {formatPrice(Number(item.price) * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* Price breakdown */}
        <div className="ml-auto mt-6 max-w-sm space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-500">{t.orders.subtotal}</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-neutral-500">{t.orders.shippingFee}</span>
            <span>{formatPrice(shippingFee)}</span>
          </div>

          <div className="flex justify-between border-t border-neutral-200 pt-4 text-base font-medium">
            <span>{t.orders.total}</span>
            <span>{formatPrice(order.totalAmount)}</span>
          </div>
        </div>
      </section>

      {/* Next actions */}
      <div className="mt-12 flex flex-wrap justify-center gap-4">
        <Link
          to="/orders"
          className="inline-block border border-neutral-900 px-8 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100"
        >
          {t.orders.viewMyOrders}
        </Link>
        <Link
          to="/products"
          className="inline-block bg-neutral-900 px-8 py-3 text-sm font-medium text-white transition hover:bg-neutral-700"
        >
          {t.orders.continueShopping}
        </Link>
      </div>
    </div>
  );
}
