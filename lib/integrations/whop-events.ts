/** Webhook payload parsing. Whop sends either its original or its dated API shape. */

type Money = number | string | { amount?: string | number | null; currency?: string | null } | null;

export type RefundData = {
  id?: string;
  status?: string | null;
  amount?: Money;
  currency?: string | null;
  payment_id?: string | null;
  payment?: {
    id?: string;
    total?: Money;
    currency?: string | null;
    membership?: { id?: string } | null;
    metadata?: Record<string, unknown> | null;
  } | null;
};

function money(value: Money | undefined, fallbackCurrency?: string | null) {
  if (value == null) return null;
  const nested = typeof value === "object";
  const amount = Number(nested ? value.amount : value);
  if (!Number.isFinite(amount)) return null;
  const currency = (nested ? value.currency : fallbackCurrency) || null;
  return { amount, currency: currency?.toLowerCase() || null };
}

export function parseRefund(data: RefundData) {
  const amount = money(data.amount, data.currency);
  const paymentId = data.payment_id || data.payment?.id;
  if (!data.id || !paymentId || !amount) return null;
  const total = money(data.payment?.total, data.payment?.currency);
  const comparable = total && total.amount > 0 && total.currency === amount.currency;
  const orderId = data.payment?.metadata?.orderId ?? data.payment?.metadata?.order_id;
  return {
    refundId: data.id,
    succeeded: data.status === "succeeded",
    paymentId,
    membershipId: data.payment?.membership?.id,
    orderId: typeof orderId === "string" ? orderId : undefined,
    amountMinor: Math.round(amount.amount * 100),
    /** Share of the payment refunded. Accounts for tax, coupons and currency. */
    share: comparable ? Math.min(1, amount.amount / total.amount) : null,
  };
}

/** What the refund is worth against our recorded order amount. */
export function refundAgainstOrder(refund: { amountMinor: number; share: number | null }, grossAmount: number) {
  const minor = refund.share == null ? refund.amountMinor : Math.round(refund.share * grossAmount);
  return Math.max(0, Math.min(grossAmount, minor));
}
