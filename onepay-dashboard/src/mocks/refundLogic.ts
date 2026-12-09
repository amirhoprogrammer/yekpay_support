import { mockConfig } from "./config";
import {
  addTransaction,
  getIdempotentResponse,
  getRefundsOf,
  getTransactionById,
  saveIdempotentResponse,
  updateTransaction,
} from "./db";

import type { RefundTransaction } from "../features/transactions/types/transaction";
import { getRefundableAmount, isRefundablePayment } from "../features/transactions/utils/refundable";

export interface MockResponse {
  status: number;
  body: Record<string, unknown>;
  replayed?: boolean; // true when this is a saved answer for a repeated key
}

export interface RefundRequest {
  paymentId: string;
  key: string; // Idempotency-Key
  amount: unknown; // untrusted: comes from the network
  reason: unknown;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ---------------------------------------------------------------------------
// Settlement: a pending refund ends as succeeded or failed later
// ---------------------------------------------------------------------------

function updatePaymentStatus(paymentId: string): void {
  const payment = getTransactionById(paymentId);
  if (!payment) return;

  const refunded = getRefundsOf(paymentId)
    .filter((refund) => refund.status === "succeeded")
    .reduce((sum, refund) => sum + BigInt(refund.amount), 0n);

  updateTransaction(paymentId, {
    status: refunded >= BigInt(payment.amount) ? "refunded" : "partially_refunded",
  });
}

export function settleRefund(refundId: string): void {
  const refund = getTransactionById(refundId);
  if (!refund || refund.type !== "refund" || refund.status !== "pending") return;

  const failed = Math.random() < mockConfig.refund.failureRate;
  updateTransaction(refundId, { status: failed ? "failed" : "succeeded" });

  if (!failed) updatePaymentStatus(refund.parentId);
}

export function scheduleSettlement(refundId: string): void {
  const { settleMinMs, settleMaxMs } = mockConfig.refund;
  setTimeout(() => settleRefund(refundId), randomBetween(settleMinMs, settleMaxMs));
}

// ---------------------------------------------------------------------------
// The business rules (no waiting here, so it is easy to test)
// ---------------------------------------------------------------------------

export function registerRefund({ paymentId, key, amount, reason }: RefundRequest): MockResponse {
  // Same key + same body = same answer. Same key + other body = conflict.
  const requestHash = JSON.stringify([paymentId, amount, reason]);
  const saved = getIdempotentResponse(key);

  if (saved) {
    if (saved.requestHash !== requestHash) {
      return { status: 409, body: { code: "IDEMPOTENCY_KEY_REUSED" } };
    }
    return { status: saved.status, body: saved.body as Record<string, unknown>, replayed: true };
  }

  const payment = getTransactionById(paymentId);
  if (!payment) return { status: 404, body: { code: "NOT_FOUND" } };

  if (payment.type !== "payment" || !isRefundablePayment(payment)) {
    return { status: 422, body: { code: "NOT_REFUNDABLE" } };
  }

  // a positive whole number as text, without leading zeros: "40000"
  if (typeof amount !== "string" || !/^[1-9]\d*$/.test(amount)) {
    return { status: 422, body: { code: "INVALID_AMOUNT" } };
  }

  if (typeof reason !== "string" || reason.trim() === "") {
    return { status: 422, body: { code: "INVALID_REASON" } };
  }

  if (BigInt(amount) > getRefundableAmount(payment, getRefundsOf(payment.id))) {
    return { status: 422, body: { code: "AMOUNT_EXCEEDS_REFUNDABLE" } };
  }

  const refund: RefundTransaction = {
    id: `tx_rf_${crypto.randomUUID().replaceAll("-", "").slice(0, 8)}`,
    type: "refund",
    parentId: payment.id,
    status: "pending",
    amount,
    fee: "0",
    currency: payment.currency,
    createdAt: new Date().toISOString(),
    orderId: payment.orderId,
    customer: payment.customer,
    card: payment.card,
    description: reason.trim(),
  };

  addTransaction(refund);
  scheduleSettlement(refund.id);

  // Save a COPY: the stored refund will change later (pending -> succeeded),
  // but a repeated request must get the FIRST answer.
  const first: MockResponse = { status: 201, body: { ...refund } };
  saveIdempotentResponse(key, { requestHash, status: first.status, body: { ...refund } });
  return first;
}

// ---------------------------------------------------------------------------
// The slow, imperfect part: latency and 504
// ---------------------------------------------------------------------------

export async function handleRefundRequest(request: RefundRequest): Promise<MockResponse> {
  const { minDelayMs, maxDelayMs, gatewayTimeoutMs, timeoutRegisteredChance, quickDelayMs } =
    mockConfig.refund;

  const latency = randomBetween(minDelayMs, maxDelayMs);
  const timesOut = latency > gatewayTimeoutMs;

  // After a timeout the refund may or may not exist: the client cannot know
  const register = !timesOut || Math.random() < timeoutRegisteredChance;

  if (!register) {
    await sleep(gatewayTimeoutMs);
    return { status: 504, body: { code: "GATEWAY_TIMEOUT" } };
  }

  // The refund is saved NOW, the answer comes later (like a real server).
  // So a duplicate request that arrives while we wait gets the saved answer.
  const result = registerRefund(request);
  const isNewRefund = result.status === 201 && !result.replayed;

  if (!isNewRefund) {
    await sleep(quickDelayMs); // validation errors and replays are fast
    return result;
  }

  await sleep(timesOut ? gatewayTimeoutMs : latency);
  return timesOut ? { status: 504, body: { code: "GATEWAY_TIMEOUT" } } : result;
}
