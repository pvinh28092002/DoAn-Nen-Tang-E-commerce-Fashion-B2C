import { useLanguage } from "../../../context/LanguageContext";
import type { Order, OrderStatus, PaymentStatus } from "../types";
import { formatPrice } from "../../../lib/format-price";

interface OrderTableProps {
  orders: Order[];
  onView: (order: Order) => void;
  emptyTitle?: string;
  emptyMessage?: string;
}

const orderStatusStyles: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PROCESSING: "bg-blue-100 text-blue-800",
  SHIPPED: "bg-violet-100 text-violet-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-700",
};

const paymentStatusStyles: Record<PaymentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
  REFUNDED: "bg-gray-100 text-gray-700",
};

export default function OrderTable({
  orders,
  onView,
  emptyTitle,
  emptyMessage,
}: OrderTableProps) {
  const { t, dateLocale } = useLanguage();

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
    <div className="relative overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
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
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colTotal}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colPayment}
            </th>
            <th scope="col" className="px-4 py-3">
              {t.admin.orders.colStatus}
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">{t.common.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {orders.map((order) => (
            <tr key={order.id} className="align-top hover:bg-gray-50">
              <th scope="row" className="px-4 py-4 font-medium text-gray-900">
                <span className="block" title={order.id}>
                  #{order.id.slice(-8).toUpperCase()}
                </span>
                <span className="mt-1 block font-normal text-gray-500">
                  {formatDate(order.createdAt)}
                </span>
              </th>
              <td className="px-4 py-4">
                <span className="block font-medium text-gray-900">
                  {order.recipient}
                </span>
                <span className="mt-1 block text-gray-500">{order.phone}</span>
              </td>
              <td className="px-4 py-4">{order.items.length}</td>
              <td className="whitespace-nowrap px-4 py-4 font-medium">
                {formatPrice(order.totalAmount)}
              </td>
              <td className="px-4 py-4">
                <span className="block">
                  {order.payment
                    ? t.status.paymentMethod[order.payment.method]
                    : t.admin.orders.unknownMethod}
                </span>
                <span
                  className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-medium ${paymentStatusStyles[order.paymentStatus]}`}
                >
                  {t.status.payment[order.paymentStatus]}
                </span>
              </td>
              <td className="px-4 py-4">
                <span
                  className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${orderStatusStyles[order.status]}`}
                >
                  {t.status.order[order.status]}
                </span>
              </td>
              <td className="px-4 py-4 text-right">
                <button
                  type="button"
                  onClick={() => onView(order)}
                  className="min-h-10 font-medium text-brand underline underline-offset-4 hover:text-ink"
                >
                  {t.admin.orders.viewDetails}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
