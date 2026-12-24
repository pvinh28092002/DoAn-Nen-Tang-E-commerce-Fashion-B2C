import type { OrderStatus, PaymentStatus } from "../orders/types";
import type { ProductStatus } from "../products/types";

export const orderStatuses: OrderStatus[] = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
export const paymentStatuses: PaymentStatus[] = ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];
export const productStatuses: ProductStatus[] = ["ACTIVE", "INACTIVE", "ARCHIVED"];

export function orderFilters(params: URLSearchParams) {
  const reconciliation = params.get("view") === "reconciliation";
  return {
    reconciliation,
    status: reconciliation ? "CANCELLED" as const : orderStatuses.find(s => s === params.get("status")),
    paymentStatus: reconciliation ? "COMPLETED" as const : paymentStatuses.find(s => s === params.get("paymentStatus")),
  };
}

export function productView(params: URLSearchParams) {
  return params.get("view") === "inventory" ? "inventory" : productStatuses.find(s => s === params.get("status"));
}
