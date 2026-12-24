import { useLanguage } from "../../../context/LanguageContext";
import { Link, useLocation } from "react-router";
import OrderBadge from "./OrderBadge";
import { adminActions } from "../status-rules";
import type { Order } from "../types";
import { formatPrice } from "../../../lib/format-price";

interface OrderTableProps {
  orders: Order[];
  onAdvance: (order: Order, status: "SHIPPED" | "DELIVERED") => void;
  saving: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
}

export default function OrderTable({
  orders,
  onAdvance,
  saving,
  emptyTitle,
  emptyMessage,
}: OrderTableProps) {
  const { t, dateLocale } = useLanguage();

  const { search } = useLocation();

  function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? t.admin.orders.unknownDate
      : date.toLocaleString(dateLocale, {
          dateStyle: "medium",
          timeStyle: "short",
        });
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white px-4 py-12 text-center">
        <h2 className="font-medium text-gray-900">
          {emptyTitle ?? t.admin.orders.emptyTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {emptyMessage ?? t.admin.orders.emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="admin-table">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="bg-gray-50 text-sm">
          <tr>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colOrder}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colCustomer}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colItems}
            </th>
            <th scope="col" className="text-right">
              {t.admin.orders.colTotal}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colPayment}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colStatus}
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="block text-right">{t.common.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {orders.map(order => {
            const next = adminActions(order).orders.find(s => s === "SHIPPED" || s === "DELIVERED");
            const detail = { search, hash: order.id };
            const reviewPayment = (order.status === "CANCELLED" && order.paymentStatus === "COMPLETED") ||
              (order.status === "PENDING" && order.payment?.method === "BANK_TRANSFER" && order.paymentStatus !== "COMPLETED");
            return (
              <tr key={order.id}>
                <th scope="row" className="font-medium">
                  <Link to={detail} state={{ fromList: true }} title={order.id} className="text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand">
                    #{order.id.slice(-8).toUpperCase()}
                  </Link>
                  <span className="mt-1 block text-xs font-normal text-muted">{formatDate(order.createdAt)}</span>
                </th>
                <td>
                  <span className="block font-medium">{order.recipient}</span>
                  <span className="mt-1 block text-xs text-muted">{order.phone}</span>
                </td>
                <td>{order.items.reduce((count, item) => count + item.quantity, 0)}</td>
                <td className="whitespace-nowrap text-right font-medium">{formatPrice(order.totalAmount)}</td>
                <td>
                  <span className="mb-1 block text-xs text-muted">
                    {order.payment ? order.payment.method === "COD" ? "COD" : t.status.paymentMethod.BANK_TRANSFER : t.admin.orders.unknownMethod}
                  </span>
                  <OrderBadge payment={order.paymentStatus} />
                </td>
                <td><OrderBadge status={order.status} /></td>
                <td className="whitespace-nowrap text-right font-medium text-brand">
                  {next ? (
                    <button type="button" disabled={saving} onClick={() => onAdvance(order, next)}
                      className="rounded-md border border-line px-3 py-2 hover:bg-brand hover:text-white">
                      {t.admin.orders[next]}
                    </button>
                  ) : (
                    <Link to={detail} state={{ fromList: true }} className="inline-block py-2 hover:underline">
                      {reviewPayment ? t.admin.orders.reviewPayment : order.status === "PENDING" ? t.admin.orders.review : t.admin.orders.viewDetails}
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
