import Dialog from "../../../components/Dialog";
import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { Order, UpdateOrderStatusInput } from "../types";
import { adminActions } from "../status-rules";
import { formatPrice } from "../../../lib/format-price";

interface OrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onUpdateStatus: (id: string, input: UpdateOrderStatusInput) => Promise<Order>;
}

export default function OrderDetailModal({
  order,
  onClose,
  onUpdateStatus,
}: OrderDetailModalProps) {
  const { t, lang } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveStatus(input: UpdateOrderStatusInput) {
    const vi = lang === "vi";
    if (input.paymentStatus === "REFUNDED") {
      if (!window.confirm(vi ? "Đã hoàn tiền thực tế? Thao tác này chỉ ghi nhận kết quả." : "Has the refund been issued? This only records it.")) return;
      input.refundConfirmed = true;
    } else if (input.paymentStatus && !window.confirm(vi ? "Đã thu đủ tiền COD?" : "Full COD amount received?")) return;
    if (input.orderStatus === "CANCELLED" && !window.confirm(vi ? "Hủy đơn và hoàn kho?" : "Cancel and restore stock?")) return;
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
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-4 shadow-panel sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="order-detail-title" className="text-xl font-semibold">
              {t.admin.orders.detailTitle}
            </h2>
            <p className="mt-1 break-all text-sm text-gray-500">
              {t.admin.orders.orderIdLabel}: {order.id}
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

        <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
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
          <div>
            <dt className="text-gray-500">{t.admin.orders.orderStatus}</dt>
            <dd className="mt-1 font-medium">{t.status.order[order.status]}</dd>
          </div>
          <div>
            <dt className="text-gray-500">{t.admin.orders.payment}</dt>
            <dd className="mt-1 font-medium">
              {order.payment
                ? `${t.status.paymentMethod[order.payment.method]} · ${t.status.payment[order.paymentStatus]}`
                : t.admin.orders.paymentUnavailable}
            </dd>
          </div>
        </dl>

        <section
          aria-labelledby="order-status-title"
          className="mt-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setIsEditingStatus((editing) => !editing)}
              disabled={isSaving || (!availableOrderStatuses.length && !availablePaymentStatuses.length)}
              className="w-full rounded-md border border-gray-300 bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEditingStatus
                ? t.admin.orders.done
                : t.admin.orders.updateStatus}
            </button>
          </div>

          {isEditingStatus && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block text-gray-600">
                  {t.admin.orders.orderStatus}
                </span>
                <select
                  value={order.status}
                  onChange={(event) =>
                    void saveStatus({
                      orderStatus: event.target.value as NonNullable<
                        UpdateOrderStatusInput["orderStatus"]
                      >,
                    })
                  }
                  disabled={isSaving || availableOrderStatuses.length === 0}
                  className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 disabled:bg-gray-100"
                >
                  <option value={order.status}>
                    {t.status.order[order.status]}
                  </option>
                  {availableOrderStatuses.map((status) => (
                    <option key={status} value={status}>
                      {t.status.order[status]}
                    </option>
                  ))}
                </select>
              </label>

              {order.payment ? (
                <label className="text-sm">
                  <span className="mb-1 block text-gray-600">
                    {t.admin.orders.paymentStatus}
                  </span>
                  <select
                    value={order.paymentStatus}
                    onChange={(event) =>
                      void saveStatus({
                        paymentStatus: event.target
                          .value as Order["paymentStatus"],
                      })
                    }
                    disabled={isSaving || availablePaymentStatuses.length === 0}
                    className="w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 disabled:bg-gray-100"
                  >
                    <option value={order.paymentStatus}>
                      {t.status.payment[order.paymentStatus]}
                    </option>
                    {availablePaymentStatuses.map((status) => (
                      <option key={status} value={status}>
                        {t.status.payment[status]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="self-center text-sm text-gray-500">
                  {t.admin.orders.noPaymentRecord}
                </p>
              )}
            </div>
          )}

          {order.status === "CANCELLED" && order.paymentStatus === "COMPLETED" && (
            <p role="alert" className="text-amber-800">{lang === "vi" ? "Đã thu tiền sau khi hủy. Cần đối soát." : "Paid on a cancelled order. Reconcile payment."}</p>
          )}
          {order.status === "CANCELLED" && !availablePaymentStatuses.length && (
            <p className="text-sm text-gray-500">
              {t.admin.orders.cancelledNoChange}
            </p>
          )}
          {isEditingStatus &&
            order.status !== "CANCELLED" &&
            availableOrderStatuses.length === 0 &&
            availablePaymentStatuses.length === 0 && (
              <p className="text-sm text-gray-500">
                {t.admin.orders.noFurtherChanges}
              </p>
            )}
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
              {t.common.itemsCount(order.items.length)}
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
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {isSaving ? t.common.saving : t.admin.orders.close}
          </button>
        </div>
      </section>
    </Dialog>
  );
}
