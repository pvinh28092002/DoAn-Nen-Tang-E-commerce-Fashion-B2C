import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useListParams } from "../../features/admin/useListParams";
import { orderFilters, orderStatuses, paymentStatuses } from "../../features/admin/views";
import { useLanguage } from "../../context/LanguageContext";
import {
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
} from "../../features/orders/api";
import OrderTable from "../../features/orders/components/OrderTable";
import OrderDetailModal from "../../features/orders/components/OrderDetailModal";
import type {
  Order,
  UpdateOrderStatusInput,
} from "../../features/orders/types";
import Pagination from "../../components/Pagination";

export default function OrdersPage() {
  const { t } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const { params, page, pageSize, search, change } = useListParams();
  const { status: orderStatus, paymentStatus, reconciliation } = orderFilters(params);
  const [loaded, setLoaded] = useState<URLSearchParams>();
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<Order>();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ params: URLSearchParams; message: string; failed?: boolean }>();
  const selected = location.hash.slice(1);
  const selectedOrder = updated?.id === selected ? updated : loaded === params && orders.find(order => order.id === selected);
  const [totalItems, setTotalItems] = useState(0);
  const [refreshVersion, setRefreshVersion] = useState(0);

  // Refresh after closing so a change that removes the last row cannot dismiss the dialog.
  if (updated && updated.id !== selected) {
    setUpdated(undefined);
    setLoaded(undefined);
    setRefreshVersion(v => v + 1);
  }

  const handleUpdateStatus = async (
    id: string,
    input: UpdateOrderStatusInput,
  ): Promise<Order> => {
    const updated = await updateOrderStatusAdmin(id, input);
    setUpdated(updated);
    return updated;
  };

  async function advance(order: Order, status: "SHIPPED" | "DELIVERED") {
    if (saving) return;
    const ref = order.id.slice(-8).toUpperCase();
    if (!window.confirm(t.admin.orders.advance(t.status.order[status], ref))) return;
    setSaving(true);
    setFeedback(undefined);
    try {
      await updateOrderStatusAdmin(order.id, { orderStatus: status });
      setFeedback({ params, message: `#${ref} · ${t.admin.orders.statusUpdated}` });
    } catch (err) {
      setFeedback({ params, failed: true, message: err instanceof Error ? err.message : t.admin.orders.updateFailed });
    } finally {
      setLoaded(undefined);
      setRefreshVersion(v => v + 1);
      setSaving(false);
    }
  }

  useEffect(() => {
    let isCurrent = true;
    const timer = window.setTimeout(() => {
      setLoaded(undefined);
      setError(null);

      getAllOrdersAdmin({
        page,
        pageSize,
        search,
        ...(orderStatus && { status: orderStatus }),
        ...(paymentStatus && { paymentStatus }),
      })
        .then((result) => {
          if (isCurrent) {
            setTotalItems(result.totalItems);
            setOrders(result.items);
            const last = Math.max(1, result.totalPages);
            if (page > last) change("page", last, true);
          }
        })
        .catch((loadError: unknown) => {
          if (isCurrent) {
            setError(
              loadError instanceof Error ? loadError.message : "__FALLBACK__",
            );
          }
        })
        .finally(() => {
          if (isCurrent) setLoaded(params);
        });
    }, search ? 300 : 0);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [page, pageSize, search, orderStatus, paymentStatus, refreshVersion, params, change]);

  const title = reconciliation ? t.admin.layout.reconciliation : orderStatus ? t.status.order[orderStatus] : t.admin.layout.allOrders;
  const displayError =
    error === "__FALLBACK__" ? t.admin.orders.loadError : error;

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">{title}</h1>

      <div className={`grid gap-3 ${reconciliation ? "sm:max-w-lg" : orderStatus ? "sm:grid-cols-2" : "md:grid-cols-3"}`}>
        <div>
          <label
            htmlFor="order-search"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.orders.searchLabel}
          </label>
          <input
            id="order-search"
            type="search"
            value={search}
            maxLength={200}
            onChange={event => change("search", event.target.value, true)}
            placeholder={t.admin.orders.searchPlaceholder}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        {!orderStatus && <div>
          <label
            htmlFor="order-status-filter"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.orders.orderStatusFilter}
          </label>
          <select
            id="order-status-filter"
            value=""
            onChange={event => change("status", event.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t.admin.orders.allStatuses}</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {t.status.order[status]}
              </option>
            ))}
          </select>
        </div>}
        {!reconciliation && <div>
          <label
            htmlFor="payment-status-filter"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.orders.paymentStatusFilter}
          </label>
          <select
            id="payment-status-filter"
            value={paymentStatus ?? ""}
            onChange={event => change("paymentStatus", event.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t.admin.orders.allPaymentStatuses}</option>
            {paymentStatuses.map((status) => (
              <option key={status} value={status}>
                {t.status.payment[status]}
              </option>
            ))}
          </select>
        </div>}
      </div>

      {feedback?.params === params && <p role={feedback.failed ? "alert" : "status"} className={feedback.failed ? "text-error" : "text-success"}>{feedback.message}</p>}
      {loaded !== params ? (
        <p className="py-10 text-center text-sm text-gray-500" role="status">
          {t.admin.orders.loading}
        </p>
      ) : displayError ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {displayError}{" "}
          <button className="underline" onClick={() => setRefreshVersion(v => v + 1)}>{t.common.tryAgain}</button>
        </div>
      ) : (
        <>
          <OrderTable
            orders={orders}
            onAdvance={advance}
            saving={saving}
            emptyTitle={
              search || orderStatus || paymentStatus
                ? t.admin.orders.emptyMatchingTitle
                : t.admin.orders.emptyTitle
            }
            emptyMessage={
              search || orderStatus || paymentStatus
                ? t.admin.orders.emptyMatchingMessage
                : t.admin.orders.emptyMessage
            }
          />
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={value => change("page", value)}
            onPageSizeChange={value => change("pageSize", value)}
          />
        </>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          context={title}
          onClose={() => {
            if (location.state?.fromList) navigate(-1);
            else navigate({ search: location.search }, { replace: true });
          }}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
    </section>
  );
}
