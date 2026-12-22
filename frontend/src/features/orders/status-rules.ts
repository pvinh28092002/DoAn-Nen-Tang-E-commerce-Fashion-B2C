import type { Order, OrderStatus, PaymentStatus } from "./types";

export function canCancel(order: Order) {
  return order.status === "PENDING" && order.payment?.status === order.paymentStatus &&
    ["PENDING", "FAILED"].includes(order.paymentStatus);
}

export function adminActions(order: Order) {
  const orders: OrderStatus[] = [];
  const payments: PaymentStatus[] = [];
  const { status, payment } = order;
  if (payment?.status !== order.paymentStatus) return { orders, payments };

  const paid = payment.status === "COMPLETED";
  const cod = payment.method === "COD";
  if (paid || (cod && payment.status === "PENDING")) {
    if (status === "PENDING") orders.push("PROCESSING");
    if (status === "PROCESSING") orders.push("SHIPPED");
    if (status === "SHIPPED") orders.push("DELIVERED");
  }
  if (canCancel(order)) orders.push("CANCELLED");
  if (cod && status !== "CANCELLED" && ["PENDING", "FAILED"].includes(payment.status)) payments.push("COMPLETED");
  if (paid && (status === "CANCELLED" || status === "DELIVERED")) payments.push("REFUNDED");
  return { orders, payments };
}
