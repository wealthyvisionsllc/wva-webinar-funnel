import test from "node:test";
import assert from "node:assert/strict";
import { parseRefund, refundAgainstOrder } from "../lib/integrations/whop-events.ts";

const legacy = (amount, payment = {}) => ({
  id: "rf_1",
  status: "succeeded",
  amount,
  currency: "usd",
  payment: { id: "pay_1", total: 27, currency: "usd", metadata: { orderId: "order-1" }, ...payment },
});

test("full refund in the original payload shape covers the whole order", () => {
  const refund = parseRefund(legacy(27));
  assert.equal(refund.paymentId, "pay_1");
  assert.equal(refund.orderId, "order-1");
  assert.equal(refundAgainstOrder(refund, 2700), 2700);
});

test("dated payload shape uses payment_id and a money object", () => {
  const refund = parseRefund({
    id: "rf_2",
    status: "succeeded",
    payment_id: "pay_2",
    amount: { amount: "10.00", currency: "usd" },
  });
  assert.equal(refund.paymentId, "pay_2");
  assert.equal(refundAgainstOrder(refund, 2700), 1000);
});

test("a couponed or taxed payment refunded in full still counts as full", () => {
  assert.equal(refundAgainstOrder(parseRefund(legacy(20, { total: 20 })), 2700), 2700);
  assert.equal(refundAgainstOrder(parseRefund(legacy(29.16, { total: 29.16 })), 2700), 2700);
});

test("pending refunds are not counted and unlinked refunds are not parsed", () => {
  assert.equal(parseRefund({ ...legacy(27), status: "pending" }).succeeded, false);
  assert.equal(parseRefund({ ...legacy(27), payment: null }), null);
});
