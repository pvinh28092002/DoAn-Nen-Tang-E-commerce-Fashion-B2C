import { useLanguage } from "../../../context/LanguageContext";
import type { OrderStatus, PaymentStatus } from "../types";

const styles = {
  PENDING: "bg-amber-50 text-amber-800",
  PROCESSING: "bg-blue-50 text-blue-800",
  SHIPPED: "bg-violet-50 text-violet-800",
  DELIVERED: "bg-green-50 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-700",
  COMPLETED: "bg-green-50 text-green-800",
  FAILED: "bg-red-50 text-red-800",
  REFUNDED: "bg-gray-100 text-gray-700",
};

export default function OrderBadge(props: { status: OrderStatus } | { payment: PaymentStatus }) {
  const { t } = useLanguage();
  const value = "payment" in props ? props.payment : props.status;
  return (
    <span className={`inline-block whitespace-nowrap rounded-control px-2 py-1 text-xs font-medium ${styles[value]}`}>
      {"payment" in props ? t.status.payment[props.payment] : t.status.order[props.status]}
    </span>
  );
}
