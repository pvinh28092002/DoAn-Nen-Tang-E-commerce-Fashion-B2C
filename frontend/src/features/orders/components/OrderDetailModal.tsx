import Dialog from "../../../components/Dialog";
import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { Order, UpdateOrderStatusInput } from "../types";
import OrderBadge from "./OrderBadge";
import { orderStatuses } from "../../admin/views";
import { adminActions } from "../status-rules";
import { formatPrice } from "../../../lib/format-price";

interface OrderDetailModalProps {
  order: Order;
  context: string;
  onClose: () => void;
  onUpdateStatus: (id: string, input: UpdateOrderStatusInput) => Promise<Order>;
}

export default function OrderDetailModal({
  order,
  context,
  onClose,
  onUpdateStatus,
}: OrderDetailModalProps) {
  const { t, dateLocale } = useLanguage();
  const labels = t.admin.orders;
  const ref = order.id.slice(-8).toUpperCase();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveStatus(input: UpdateOrderStatusInput) {
    const message = input.paymentStatus === "REFUNDED" ? labels.confirmRefund
      : input.paymentStatus ? labels.confirmCOD
      : input.orderStatus === "CANCELLED" ? labels.confirmCancel
      : labels.advance(t.status.order[input.orderStatus!], ref);
    if (!window.confirm(message)) return;
    if (input.paymentStatus === "REFUNDED") input.refundConfirmed = true;
    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      await onUpdateStatus(order.id, input);
      setNotice(t.admin.orders.statusUpdated);
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : t.admin.orders.updateFailed,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const { orders: availableOrderStatuses, payments: availablePaymentStatuses } = adminActions(order);

  return (
    <Dialog
      label={t.admin.orders.detailTitle}
      onDismiss={() => { if (!isSaving) onClose(); }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 p-3 sm:p-5"
    >
      <section
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-panel sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-muted">{labels.title} / {context} / #{ref}</p>
            <h2 id="order-detail-title" className="text-xl font-semibold">
              {t.admin.orders.detailTitle}
            </h2>
            <p className="mt-1 break-all text-sm text-gray-500">
              {t.admin.orders.orderIdLabel}: {order.id} · {new Date(order.createdAt).toLocaleString(dateLocale)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={t.admin.orders.closeDetails}
            className="rounded-md px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        <section aria-label={labels.orderStatus} className="mt-5">
          {order.status === "CANCELLED" ? <OrderBadge status="CANCELLED" /> : (
            <ol className="grid grid-cols-4 gap-1 text-center text-xs sm:text-sm">
              {orderStatuses.filter(status => status !== "CANCELLED").map((status, index) => (
                <li key={status} aria-current={status === order.status ? "step" : undefined}
                  className={`border-t-4 pt-2 aria-[current=step]:font-bold ${index <= orderStatuses.indexOf(order.status) ? "border-brand text-brand" : "border-line text-muted"}`}>
                  {t.status.order[status]}
                </li>
              ))}
            </ol>
          )}
        </section>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-gray-500">{t.admin.orders.customer}</dt>
            <dd className="mt-1 font-medium">{order.recipient}</dd>
          </div>
          <div>
            <dt className="text-gray-500">{t.admin.orders.phone}</dt>
            <dd className="mt-1 font-medium">{order.phone}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-gray-500">{t.admin.orders.deliveryAddress}</dt>
            <dd className="mt-1 font-medium">
              {[order.address, order.ward, order.district, order.city]
                .filter(Boolean)
                .join(", ")}
            </dd>
          </div>
        </dl>

        <section className="mt-5 space-y-2 rounded-md bg-surface p-3 text-sm">
          <h3 className="font-semibold">{labels.payment}</h3>
          {order.payment ? (
            <div className="flex flex-wrap items-center gap-2">
              {t.status.paymentMethod[order.payment.method]}
              <OrderBadge payment={order.paymentStatus} />
              <strong className="ml-auto">{formatPrice(order.totalAmount)}</strong>
            </div>
          ) : <p>{labels.noPaymentRecord}</p>}
          {order.payment && order.payment.status !== order.paymentStatus && <p role="alert" className="text-error">{labels.inconsistent}</p>}
          {order.status === "CANCELLED" && order.paymentStatus === "COMPLETED" && <p role="alert" className="text-warning">{labels.reconcile}</p>}
          {order.status === "PENDING" && order.payment?.method === "BANK_TRANSFER" && order.paymentStatus === "PENDING" && <p>{labels.waiting}</p>}
          {availablePaymentStatuses.map(paymentStatus => (
            <button key={paymentStatus} type="button" disabled={isSaving}
              onClick={() => void saveStatus({ paymentStatus })}
              className="rounded-md border border-line bg-white px-3 py-2 font-medium text-brand hover:border-brand">
              {paymentStatus === "REFUNDED" ? labels.refund : labels.collect}
            </button>
          ))}
        </section>

        <section aria-label={t.common.actions} className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
            {availableOrderStatuses.map(orderStatus => (
              <button type="button" key={orderStatus} disabled={isSaving}
                onClick={() => void saveStatus({ orderStatus })}
                className={`rounded-md px-4 py-2 ${orderStatus === "CANCELLED" ? "border border-red-200 text-error" : "bg-brand text-white hover:bg-ink"}`}>
                {orderStatus === "PENDING" ? t.status.order[orderStatus] : labels[orderStatus]}
              </button>
            ))}
          </div>
          {!availableOrderStatuses.length && !availablePaymentStatuses.length &&
            <p className="text-sm text-muted">{order.status === "CANCELLED" ? labels.cancelledNoChange : labels.noFurtherChanges}</p>}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-green-700">
              {notice}
            </p>
          )}
        </section>

        <section aria-labelledby="order-items-title" className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 id="order-items-title" className="font-semibold">
              {t.admin.orders.itemsHeading}
            </h3>
            <span className="text-sm text-gray-500">
              {t.common.itemsCount(order.items.reduce((count, item) => count + item.quantity, 0))}
            </span>
          </div>

          {order.items.length === 0 ? (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-gray-500">
              {t.admin.orders.noItems}
            </p>
          ) : (
            <ul className="space-y-3">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-medium text-gray-900">
                        {item.productName}
                      </h4>
                      <p className="mt-1 text-sm text-gray-600">
                        {t.orders.sizeLabel(
                          item.size || t.admin.orders.notSpecified,
                        )}{" "}
                        ·{" "}
                        {t.orders.colorLabel(
                          item.color || t.admin.orders.notSpecified,
                        )}
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-gray-500">
                        SKU: {item.sku}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium">
                        {formatPrice(item.price)} / {t.admin.orders.each}
                      </p>
                      <p className="mt-1 text-gray-600">
                        {t.admin.orders.qty}: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-gray-100 pt-3 text-sm">
                    <span className="text-gray-500">
                      {t.admin.orders.lineTotal}
                    </span>
                    <span className="font-semibold">
                      {formatPrice(Number(item.price) * item.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-5 flex items-center justify-between rounded-md bg-gray-50 p-4">
          <span className="font-medium text-gray-700">
            {t.admin.orders.orderTotal}
          </span>
          <span className="text-lg font-semibold">
            {formatPrice(order.totalAmount)}
          </span>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-md border border-line px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            {isSaving ? t.common.saving : t.admin.orders.close}
          </button>
        </div>
      </section>
    </Dialog>
  );
}
