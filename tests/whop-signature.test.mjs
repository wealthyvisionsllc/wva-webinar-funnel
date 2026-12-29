import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, timingSafeEqual } from "node:crypto";

function verify(rawBody, headers, secret, nowMs) {
  const webhookId = headers["webhook-id"];
  const timestamp = headers["webhook-timestamp"];
  const signatureHeader = headers["webhook-signature"];
  const sentAt = Number(timestamp);
  const now = Math.floor(nowMs / 1000);
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > 300) return false;
  const digest = createHmac("sha256", secret).update(`${webhookId}.${timestamp}.${rawBody}`).digest("base64");
  const signature = signatureHeader.split(",", 2)[1];
  const left = Buffer.from(digest);
  const right = Buffer.from(signature);
  return left.length === right.length && timingSafeEqual(left, right);
}

test("whop standard webhook signature matches the documented example", () => {
  const secret = "ws_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  const rawBody = '{"id":"msg_bQPHmO2eBnHYtWWuxAN9K3Xd","type":"payment.succeeded","api_version":"v1"}';
  const headers = {
    "webhook-id": "msg_bQPHmO2eBnHYtWWuxAN9K3Xd",
    "webhook-timestamp": "1786381404",
    "webhook-signature": "v1,046B11XXOpx7zrQSTM+XYW8FwYZ+NqHCuvMDAF5Wr/A=",
  };
  assert.equal(verify(rawBody, headers, secret, 1786381404 * 1000), true);
  assert.equal(verify(rawBody, headers, secret, Date.now()), false);
});
