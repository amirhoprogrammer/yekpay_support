import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockConfig } from "./config";
import { getAllTransactions, getRefundsOf, getTransactionById, resetDb } from "./db";
import { handleRefundRequest, registerRefund } from "./refundLogic";
import type { PaymentTransaction } from "../features/transactions/types/transaction";

const original = structuredClone(mockConfig.refund);

// A payment with the given status and without any refund
function findPayment(status: string): PaymentTransaction {
  const payment = getAllTransactions().find(
    (t): t is PaymentTransaction =>
      t.type === "payment" && t.status === status && getRefundsOf(t.id).length === 0,
  );
  if (!payment) throw new Error(`no payment with status ${status}`);
  return payment;
}

const body = (response: { body: Record<string, unknown> }) => response.body;

beforeEach(() => {
  resetDb();
  Object.assign(mockConfig.refund, original, { failureRate: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("registerRefund: rules", () => {
  it("creates a pending refund and keeps the payment status until it succeeds", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");

    const response = registerRefund({ paymentId: payment.id, key: "k1", amount: "100", reason: "Test" });

    expect(response.status).toBe(201);
    expect(body(response)).toMatchObject({
      type: "refund",
      status: "pending",
      parentId: payment.id,
      amount: "100",
      currency: payment.currency,
      description: "Test",
    });
    expect(getRefundsOf(payment.id)[0].id).toBe(body(response).id); // newest first
    expect(getTransactionById(payment.id)?.status).toBe("succeeded");
  });

  it("422 AMOUNT_EXCEEDS_REFUNDABLE when the amount is too high", () => {
    const payment = findPayment("succeeded");
    const tooMuch = String(BigInt(payment.amount) + 1n);

    const response = registerRefund({ paymentId: payment.id, key: "k1", amount: tooMuch, reason: "x" });

    expect(response.status).toBe(422);
    expect(body(response).code).toBe("AMOUNT_EXCEEDS_REFUNDABLE");
    expect(getRefundsOf(payment.id)).toHaveLength(0);
  });

  it("a pending refund reserves its amount", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");

    registerRefund({ paymentId: payment.id, key: "k1", amount: payment.amount, reason: "all" });
    const second = registerRefund({ paymentId: payment.id, key: "k2", amount: "1", reason: "more" });

    expect(second.status).toBe(422);
    expect(body(second).code).toBe("AMOUNT_EXCEEDS_REFUNDABLE");
  });

  it("422 NOT_REFUNDABLE for payments that cannot be refunded", () => {
    for (const status of ["pending", "failed", "refunded", "under_review"]) {
      const payment = getAllTransactions().find((t) => t.type === "payment" && t.status === status)!;
      const response = registerRefund({ paymentId: payment.id, key: `k-${status}`, amount: "1", reason: "x" });
      expect(body(response).code, status).toBe("NOT_REFUNDABLE");
    }
  });

  it("422 INVALID_AMOUNT for amounts that are not positive whole numbers", () => {
    const payment = findPayment("succeeded");
    for (const amount of ["0", "-5", "12.5", "abc", "007", 40000, null]) {
      const response = registerRefund({ paymentId: payment.id, key: `k-${String(amount)}`, amount, reason: "x" });
      expect(body(response).code, String(amount)).toBe("INVALID_AMOUNT");
    }
  });

  it("422 INVALID_REASON and 404 for unknown payments", () => {
    const payment = findPayment("succeeded");
    expect(body(registerRefund({ paymentId: payment.id, key: "a", amount: "1", reason: "  " })).code).toBe("INVALID_REASON");
    expect(registerRefund({ paymentId: "nope", key: "b", amount: "1", reason: "x" }).status).toBe(404);
  });
});

describe("registerRefund: idempotency", () => {
  it("same key + same body returns the first answer and creates nothing new", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");
    const request = { paymentId: payment.id, key: "same", amount: "100", reason: "Test" };

    const first = registerRefund(request);
    vi.advanceTimersByTime(mockConfig.refund.settleMaxMs); // the refund settles meanwhile
    const second = registerRefund(request);

    expect(second.status).toBe(201);
    expect(second.replayed).toBe(true);
    expect(second.body).toEqual(first.body); // still "pending": the FIRST answer
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("same key + different body is a 409", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");
    registerRefund({ paymentId: payment.id, key: "same", amount: "100", reason: "Test" });

    const otherAmount = registerRefund({ paymentId: payment.id, key: "same", amount: "200", reason: "Test" });
    const otherReason = registerRefund({ paymentId: payment.id, key: "same", amount: "100", reason: "Other" });

    expect(otherAmount.status).toBe(409);
    expect(otherReason.status).toBe(409);
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("a rejected request does not use up the key", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");
    const tooMuch = String(BigInt(payment.amount) + 1n);

    expect(registerRefund({ paymentId: payment.id, key: "k", amount: tooMuch, reason: "x" }).status).toBe(422);
    expect(registerRefund({ paymentId: payment.id, key: "k", amount: "100", reason: "x" }).status).toBe(201);
  });
});

describe("settlement", () => {
  it("a full refund makes the payment 'refunded'", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");
    registerRefund({ paymentId: payment.id, key: "k", amount: payment.amount, reason: "all" });

    vi.advanceTimersByTime(mockConfig.refund.settleMaxMs);

    expect(getRefundsOf(payment.id)[0].status).toBe("succeeded");
    expect(getTransactionById(payment.id)?.status).toBe("refunded");
  });

  it("a partial refund makes the payment 'partially_refunded'", () => {
    vi.useFakeTimers();
    const payment = findPayment("succeeded");
    registerRefund({ paymentId: payment.id, key: "k", amount: "100", reason: "part" });

    vi.advanceTimersByTime(mockConfig.refund.settleMaxMs);

    expect(getTransactionById(payment.id)?.status).toBe("partially_refunded");
  });

  it("a failed refund frees the amount and keeps the payment status", () => {
    vi.useFakeTimers();
    mockConfig.refund.failureRate = 1;
    const payment = findPayment("succeeded");
    registerRefund({ paymentId: payment.id, key: "k1", amount: payment.amount, reason: "all" });

    vi.advanceTimersByTime(mockConfig.refund.settleMaxMs);

    expect(getRefundsOf(payment.id)[0].status).toBe("failed");
    expect(getTransactionById(payment.id)?.status).toBe("succeeded");
    expect(registerRefund({ paymentId: payment.id, key: "k2", amount: payment.amount, reason: "again" }).status).toBe(201);
  });
});

describe("handleRefundRequest: timing and 504", () => {
  beforeEach(() => {
    // real (short) timers: every new refund is "too slow" -> 504
    Object.assign(mockConfig.refund, {
      minDelayMs: 40, maxDelayMs: 40, gatewayTimeoutMs: 10, quickDelayMs: 0,
    });
  });

  it("answers 504, the refund exists, and the same key returns the saved 201", async () => {
    mockConfig.refund.timeoutRegisteredChance = 1;
    const payment = findPayment("succeeded");
    const request = { paymentId: payment.id, key: "retry-me", amount: "100", reason: "Test" };

    const timeout = await handleRefundRequest(request);
    expect(timeout.status).toBe(504);
    expect(getRefundsOf(payment.id)).toHaveLength(1); // it WAS registered

    const retry = await handleRefundRequest(request);
    expect(retry.status).toBe(201);
    expect(retry.replayed).toBe(true);
    expect(getRefundsOf(payment.id)).toHaveLength(1); // still one refund
  });

  it("answers 504, nothing exists, and retrying with the same key creates it once", async () => {
    mockConfig.refund.timeoutRegisteredChance = 0;
    const payment = findPayment("succeeded");
    const request = { paymentId: payment.id, key: "retry-me", amount: "100", reason: "Test" };

    expect((await handleRefundRequest(request)).status).toBe(504);
    expect(getRefundsOf(payment.id)).toHaveLength(0); // it was NOT registered

    // the retry hits the slow path again, but never creates two refunds
    mockConfig.refund.minDelayMs = 0;
    mockConfig.refund.maxDelayMs = 0;
    const retry = await handleRefundRequest(request);
    expect(retry.status).toBe(201);
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("a fast request answers 201 without a timeout", async () => {
    mockConfig.refund.minDelayMs = 0;
    mockConfig.refund.maxDelayMs = 0;
    const payment = findPayment("succeeded");

    const response = await handleRefundRequest({ paymentId: payment.id, key: "k", amount: "100", reason: "x" });
    expect(response.status).toBe(201);
  });
});
