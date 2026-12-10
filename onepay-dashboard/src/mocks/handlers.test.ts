import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { setupServer } from "msw/node";

import { handlers } from "./handlers";
import { resetDb, getAllTransactions, getRefundsOf } from "./db";
import { mockConfig } from "./config";

import type { PaymentTransaction } from "../features/transactions/types/transaction";
import { resetApiRateLimitForTests } from "./simulateNetwork";

// Start a real MSW server for Node.js tests
const server = setupServer(...handlers);

// Keep the original configuration so tests do not affect each other
const originalRefundConfig = structuredClone(mockConfig.refund);

const originalNetworkConfig = {
  errorRate: mockConfig.errorRate,
  minDelayMs: mockConfig.minDelayMs,
  maxDelayMs: mockConfig.maxDelayMs,
};

// Register MSW lifecycle
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterAll(() => {
  server.close();
});

// Reset the database and use deterministic refund settings
beforeEach(() => {
  resetDb();

  // Disable random network failures during normal tests.
  Object.assign(mockConfig, {
    errorRate: 0,
    minDelayMs: 0,
    maxDelayMs: 0,
  });

  Object.assign(mockConfig.refund, originalRefundConfig, {
    minDelayMs: 0,
    maxDelayMs: 0,
    gatewayTimeoutMs: 1000,
    quickDelayMs: 0,
    failureRate: 0,
    timeoutRegisteredChance: 1,
    settleMinMs: 60000,
    settleMaxMs: 60000,
  });

  resetApiRateLimitForTests();
});

afterEach(() => {
  server.resetHandlers();
  Object.assign(mockConfig.refund, originalRefundConfig);
  Object.assign(mockConfig, originalNetworkConfig);
  resetApiRateLimitForTests();
});

// Find a payment that can receive a refund
function findRefundablePayment(): PaymentTransaction {
  const payment = getAllTransactions().find(
    (transaction): transaction is PaymentTransaction =>
      transaction.type === "payment" &&
      transaction.status === "succeeded" &&
      getRefundsOf(transaction.id).length === 0
  );

  if (!payment) {
    throw new Error("No refundable payment found");
  }

  return payment;
}

// Send an HTTP request through MSW
async function sendRefund(
  paymentId: string,
  body: string,
  key?: string
): Promise<Response> {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (key !== undefined) {
    headers.set("Idempotency-Key", key);
  }

  return fetch(
    `http://localhost/api/v1/transactions/${encodeURIComponent(
      paymentId
    )}/refunds`,
    {
      method: "POST",
      headers,
      body,
    }
  );
}

describe("POST /api/v1/transactions/:id/refunds", () => {
  it("creates a refund and returns 201", async () => {
    const payment = findRefundablePayment();

    const response = await sendRefund(
      payment.id,
      JSON.stringify({
        amount: "100",
        reason: "Test refund",
      }),
      "refund-test-1"
    );

    const data = await response.json();

    expect(response.status).toBe(201);

    expect(data).toMatchObject({
      type: "refund",
      status: "pending",
      parentId: payment.id,
      amount: "100",
      description: "Test refund",
    });

    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("returns 400 when Idempotency-Key is missing", async () => {
    const payment = findRefundablePayment();

    const response = await sendRefund(
      payment.id,
      JSON.stringify({
        amount: "100",
        reason: "Test",
      })
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "MISSING_IDEMPOTENCY_KEY",
    });

    expect(getRefundsOf(payment.id)).toHaveLength(0);
  });

  it("returns 400 when JSON is invalid", async () => {
    const payment = findRefundablePayment();

    const response = await sendRefund(
      payment.id,
      "{ invalid json",
      "invalid-json-key"
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "INVALID_JSON",
    });
  });

  it("returns 400 when request body is not an object", async () => {
    const payment = findRefundablePayment();

    const response = await sendRefund(
      payment.id,
      JSON.stringify(["invalid", "body"]),
      "invalid-body-key"
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "INVALID_BODY",
    });
  });

  it("returns 404 when payment does not exist", async () => {
    const response = await sendRefund(
      "unknown-payment",
      JSON.stringify({
        amount: "100",
        reason: "Test",
      }),
      "not-found-key"
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("returns 422 when refund amount is invalid", async () => {
    const payment = findRefundablePayment();

    const response = await sendRefund(
      payment.id,
      JSON.stringify({
        amount: "0",
        reason: "Test",
      }),
      "invalid-amount-key"
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: "INVALID_AMOUNT",
    });

    expect(getRefundsOf(payment.id)).toHaveLength(0);
  });

  it("does not create a second refund when the same key and body are repeated", async () => {
    const payment = findRefundablePayment();

    const body = JSON.stringify({
      amount: "100",
      reason: "Test",
    });

    const first = await sendRefund(payment.id, body, "same-key");
    const firstData = await first.json();

    const second = await sendRefund(payment.id, body, "same-key");
    const secondData = await second.json();

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    expect(second.headers.get("Idempotency-Replayed")).toBe("true");

    expect(secondData).toEqual(firstData);
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("returns 409 when the same key is used with a different body", async () => {
    const payment = findRefundablePayment();

    await sendRefund(
      payment.id,
      JSON.stringify({
        amount: "100",
        reason: "First request",
      }),
      "conflict-key"
    );

    const response = await sendRefund(
      payment.id,
      JSON.stringify({
        amount: "200",
        reason: "Different request",
      }),
      "conflict-key"
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      code: "IDEMPOTENCY_KEY_REUSED",
    });

    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });

  it("handles 504 timeout and allows a safe retry", async () => {
    mockConfig.refund.minDelayMs = 20;
    mockConfig.refund.maxDelayMs = 20;
    mockConfig.refund.gatewayTimeoutMs = 5;
    mockConfig.refund.timeoutRegisteredChance = 1;

    const payment = findRefundablePayment();

    const body = JSON.stringify({
      amount: "100",
      reason: "Timeout test",
    });

    const first = await sendRefund(payment.id, body, "timeout-key");

    expect(first.status).toBe(504);
    expect(getRefundsOf(payment.id)).toHaveLength(1);

    const retry = await sendRefund(payment.id, body, "timeout-key");

    expect(retry.status).toBe(201);
    expect(retry.headers.get("Idempotency-Replayed")).toBe("true");

    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });
  it("returns 429 when POST requests exceed the rate limit", async () => {
    const payment = findRefundablePayment();

    // Freeze time to make the rate-limit test deterministic
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1000);

    try {
      const body = JSON.stringify({
        amount: "1",
        reason: "Rate limit test",
      });

      // First five requests should succeed
      for (let i = 0; i < 5; i++) {
        const response = await sendRefund(payment.id, body, `rate-limit-${i}`);

        expect(response.status).toBe(201);
      }

      // The sixth request should be blocked
      const blocked = await sendRefund(payment.id, body, "rate-limit-6");

      expect(blocked.status).toBe(429);

      expect(blocked.headers.get("Retry-After")).toBeTruthy();

      expect(await blocked.json()).toMatchObject({
        code: "RATE_LIMITED",
      });

      // No sixth refund should be created
      expect(getRefundsOf(payment.id)).toHaveLength(5);
    } finally {
      nowSpy.mockRestore();
    }
  });
});
