import { categoryRows } from "./src/features/categories/utils.ts";
import { adminActions } from "./src/features/orders/status-rules.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { orderFilters, productView } from "./src/features/admin/views.ts";

test("admin presets ignore unrelated filters and reconciliation fixes both statuses", () => {
  const params = new URLSearchParams("status=SHIPPED&paymentStatus=PENDING&page=2");
  assert.deepEqual(orderFilters(params), { status: "SHIPPED", paymentStatus: "PENDING", reconciliation: false });
  params.set("view", "reconciliation");
  assert.deepEqual(orderFilters(params), { status: "CANCELLED", paymentStatus: "COMPLETED", reconciliation: true });
  assert.equal(productView(params), undefined);
  params.set("status", "ARCHIVED");
  assert.equal(productView(params), "ARCHIVED");
  params.set("view", "inventory");
  assert.equal(productView(params), "inventory");
});

test("admin actions respect the payment record, fulfillment step and refund limits", () => {
  const order = { status: "PENDING", paymentStatus: "PENDING", payment: { method: "BANK_TRANSFER", status: "PENDING" } };
  assert.deepEqual(adminActions(order), { orders: ["CANCELLED"], payments: [] });
  order.payment.method = "COD";
  assert.deepEqual(adminActions(order), { orders: ["PROCESSING", "CANCELLED"], payments: ["COMPLETED"] });
  order.status = "PROCESSING";
  assert.deepEqual(adminActions(order).orders, ["SHIPPED"]);
  order.status = "SHIPPED";
  assert.deepEqual(adminActions(order).orders, ["DELIVERED"]);
  order.paymentStatus = "COMPLETED";
  assert.deepEqual(adminActions(order), { orders: [], payments: [] });
  order.payment.status = "COMPLETED";
  for (const status of ["DELIVERED", "CANCELLED"]) {
    assert.deepEqual(adminActions({ ...order, status }), { orders: [], payments: ["REFUNDED"] });
  }
});

test("category rows keep nested children with their parents and never drop cycles", () => {
  const rows = categoryRows([
    { id: "leaf", parentId: "child" }, { id: "root", parentId: null },
    { id: "loop", parentId: "loop" }, { id: "child", parentId: "root" },
  ]);
  assert.deepEqual(rows.map(r => [r.id, r.depth]), [["root", 0], ["child", 1], ["leaf", 2], ["loop", 0]]);
});
