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
import { resetDb, getAllTransactions, getRefundsOf, addTransaction } from "./db";
import { mockConfig } from "./config";

import type { PaymentTransaction, RefundTransaction, Transaction } from "../features/transactions/types/transaction";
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

// Create a refund for testing database ordering and GET details.
function makeTestRefund(
  payment: PaymentTransaction,
  id: string,
  createdAt: string
): RefundTransaction {
  return {
    id,
    type: "refund",
    parentId: payment.id,
    status: "succeeded",
    amount: "100",
    fee: "0",
    currency: payment.currency,
    createdAt,
    orderId: payment.orderId,
    customer: payment.customer,
    card: payment.card,
    description: id,
  };
}

// Send an HTTP GET request through MSW.
function sendGet(path: string): Promise<Response> {
  return fetch(`http://localhost/api/v1${path}`);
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
  it("returns 500 without creating a refund", async () => {
    const payment = findRefundablePayment();

    const body = JSON.stringify({
      amount: "100",
      reason: "Server error test",
    });

    // Force the simulated error.
    mockConfig.errorRate = 1;

    const response = await sendRefund(payment.id, body, "server-error-key");

    expect(response.status).toBe(500);

    expect(await response.json()).toMatchObject({
      code: "INTERNAL_ERROR",
    });

    // No refund should be registered after the server error.
    expect(getRefundsOf(payment.id)).toHaveLength(0);

    // The same request should succeed after the error is disabled.
    mockConfig.errorRate = 0;

    const retry = await sendRefund(payment.id, body, "server-error-key");

    expect(retry.status).toBe(201);
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });
  it("handles 504 when refund was not registered and allows retry", async () => {
    mockConfig.refund.minDelayMs = 20;
    mockConfig.refund.maxDelayMs = 20;
    mockConfig.refund.gatewayTimeoutMs = 5;
    mockConfig.refund.timeoutRegisteredChance = 0;

    const payment = findRefundablePayment();

    const body = JSON.stringify({
      amount: "100",
      reason: "Unregistered timeout test",
    });

    const first = await sendRefund(
      payment.id,
      body,
      "unregistered-timeout-key"
    );

    expect(first.status).toBe(504);
    expect(getRefundsOf(payment.id)).toHaveLength(0);

    // Simulate a recovered gateway for the retry.
    mockConfig.refund.minDelayMs = 0;
    mockConfig.refund.maxDelayMs = 0;

    const retry = await sendRefund(
      payment.id,
      body,
      "unregistered-timeout-key"
    );

    expect(retry.status).toBe(201);
    expect(getRefundsOf(payment.id)).toHaveLength(1);
  });
});
describe("GET /api/v1/transactions", () => {
  it("returns paginated transactions and totals across all results", async () => {
    const response = await sendGet("/transactions?page=1&size=1");

    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.items).toHaveLength(1);
    expect(data.page).toBe(1);
    expect(data.size).toBe(1);

    // Total must be calculated before pagination.
    expect(data.total).toBeGreaterThan(1);

    expect(data.totalsByCurrency).toBeDefined();

    for (const totals of Object.values(data.totalsByCurrency) as Array<{
      payments: string;
      refunds: string;
    }>) {
      expect(typeof totals.payments).toBe("string");
      expect(typeof totals.refunds).toBe("string");
    }
  });

  it("returns only refunds when type=refund is provided", async () => {
    const response = await sendGet("/transactions?type=refund&page=1&size=10");

    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.total).toBeGreaterThan(0);

    expect(
      data.items.every((item: Transaction) => item.type === "refund")
    ).toBe(true);

    for (const totals of Object.values(data.totalsByCurrency) as Array<{
      payments: string;
      refunds: string;
    }>) {
      expect(totals.payments).toBe("0");
    }
  });
  it("returns 429 when GET requests exceed the rate limit", async () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1000);

    try {
      for (let i = 0; i < 5; i++) {
        const response = await sendGet("/transactions?page=1&size=1");

        expect(response.status).toBe(200);
      }

      const blocked = await sendGet("/transactions?page=1&size=1");

      expect(blocked.status).toBe(429);
      expect(blocked.headers.get("Retry-After")).toBeTruthy();

      expect(await blocked.json()).toMatchObject({
        code: "RATE_LIMITED",
      });
    } finally {
      nowSpy.mockRestore();
    }
  });
});
describe("GET /api/v1/transactions/:id", () => {
  it("returns payment details with refunds sorted newest first", async () => {
    const payment = findRefundablePayment();

    addTransaction(
      makeTestRefund(payment, "refund-older", "2026-12-10T09:00:00.000Z")
    );

    addTransaction(
      makeTestRefund(payment, "refund-newer", "2026-12-10T11:00:00.000Z")
    );

    const response = await sendGet(`/transactions/${payment.id}`);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.type).toBe("payment");

    expect(data.refunds.map((refund: RefundTransaction) => refund.id)).toEqual([
      "refund-newer",
      "refund-older",
    ]);
  });

  it("returns a standalone refund when its ID is requested", async () => {
    const payment = findRefundablePayment();

    const refund = makeTestRefund(
      payment,
      "refund-standalone",
      "2026-12-10T12:00:00.000Z"
    );

    addTransaction(refund);

    const response = await sendGet(`/transactions/${refund.id}`);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.type).toBe("refund");
    expect(data.id).toBe(refund.id);
  });

  it("returns 404 for an unknown transaction", async () => {
    const response = await sendGet("/transactions/unknown-transaction");

    expect(response.status).toBe(404);

    expect(await response.json()).toMatchObject({
      code: "NOT_FOUND",
    });
  });
});