import assert from "node:assert/strict";
import test from "node:test";
import { bankState } from "./src/features/orders/status-rules.ts";

test("payment actions require an eligible order and respect the original hold", () => {
  const payment = { method: "BANK_TRANSFER", status: "PENDING", attempts: [] };
  const order = { status: "PENDING", paymentStatus: "PENDING", payment };
  assert.equal(bankState(order), "PENDING");
  assert.equal(bankState({ ...order, payment: { ...payment, method: "COD" } }), undefined);
  assert.equal(bankState({ ...order, status: "CANCELLED" }), undefined);
  assert.equal(bankState({ ...order, paymentStatus: "COMPLETED" }), undefined);
  assert.equal(bankState({ ...order, paymentStatus: "COMPLETED", payment: { ...payment, status: "COMPLETED" } }), undefined);
  payment.attempts = [{ status: "EXPIRED" }];
  assert.equal(bankState(order), "EXPIRED");
  order.reservationUntil = new Date(0).toISOString();
  assert.equal(bankState(order), "CLOSED");
  payment.attempts = [{ status: "UNDERPAID" }];
  assert.equal(bankState(order), "PROCESSING");
});
