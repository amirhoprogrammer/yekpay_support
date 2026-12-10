import { describe, expect, it } from "vitest";

import { MAX_PAGE_SIZE, queryTransactions } from "./queryTransactions";
import type { Transaction } from "../features/transactions/types/transaction";

let counter = 0;

// Small factory: only override what the test cares about
function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  counter += 1;
  return {
    id: `tx_${counter}`,
    type: "payment",
    parentId: null,
    status: "succeeded",
    amount: "1000",
    fee: "30",
    currency: "EUR",
    createdAt: "2026-12-08T10:00:00.000Z",
    orderId: `ORD-${counter}`,
    customer: { name: "Test", email: "test@example.com", country: "DE" },
    card: { brand: "visa", last4: "1111", country: "DE" },
    description: null,
    ...overrides,
  } as Transaction;
}

const ids = (items: Transaction[]) => items.map((item) => item.id);

describe("queryTransactions: date range", () => {
  const a = makeTx({ id: "a", createdAt: "2026-12-08T09:00:00.000Z" });
  const b = makeTx({ id: "b", createdAt: "2026-12-08T10:00:00.000Z" });
  const c = makeTx({ id: "c", createdAt: "2026-12-08T11:00:00.000Z" });
  const all = [c, b, a]; // newest first

  it("includes 'from' and excludes 'to'", () => {
    const result = queryTransactions(all, {
      from: "2026-12-08T09:00:00.000Z",
      to: "2026-12-08T11:00:00.000Z",
    });
    expect(ids(result.items)).toEqual(["b", "a"]);
  });

  it("understands ISO dates with an offset", () => {
    // 12:30+03:30 is exactly 09:00Z
    const result = queryTransactions(all, {
      from: "2026-12-08T12:30:00+03:30",
    });
    expect(ids(result.items)).toEqual(["c", "b", "a"]);
  });

  it("throws on an invalid date", () => {
    expect(() => queryTransactions(all, { from: "not-a-date" })).toThrow();
  });
});

describe("queryTransactions: status", () => {
  const all = [
    makeTx({ id: "s", status: "succeeded" }),
    makeTx({ id: "p", status: "pending" }),
    makeTx({ id: "u", status: "under_review" }),
  ];

  it("returns everything when status is empty", () => {
    expect(queryTransactions(all, { status: "" }).total).toBe(3);
  });

  it("supports several statuses separated by commas", () => {
    const result = queryTransactions(all, { status: "succeeded, pending" });
    expect(ids(result.items)).toEqual(["s", "p"]);
  });

  it("works with a status the app does not know", () => {
    const result = queryTransactions(all, { status: "under_review" });
    expect(ids(result.items)).toEqual(["u"]);
  });
});

describe("queryTransactions: search", () => {
  const byCard = makeTx({
    id: "card",
    card: { brand: "visa", last4: "4242", country: "DE" },
  });
  const byOrder = makeTx({ id: "order", orderId: "HTL-14242" });
  const byEmail = makeTx({
    id: "email",
    customer: { name: "A", email: "Lukas.M@Example.de", country: "DE" },
  });
  const all = [byCard, byOrder, byEmail];

  it("matches the last 4 digits exactly, never partially", () => {
    // only the card is searched here, so "424" must NOT match last4 "4242"
    expect(queryTransactions([byCard], { q: "424" }).total).toBe(0);
    expect(queryTransactions([byCard], { q: "4242" }).total).toBe(1);
  });

  it("'4242' finds the card AND the order that contains it", () => {
    expect(ids(queryTransactions(all, { q: "4242" }).items)).toEqual([
      "card",
      "order",
    ]);
  });

  it("matches orderId and email ignoring case and spaces", () => {
    expect(ids(queryTransactions(all, { q: " htl-1 " }).items)).toEqual([
      "order",
    ]);
    expect(ids(queryTransactions(all, { q: "LUKAS.m" }).items)).toEqual([
      "email",
    ]);
  });

  it("returns a transaction once even if several fields match", () => {
    const both = makeTx({
      id: "both",
      orderId: "ORD-4242",
      card: { brand: "visa", last4: "4242", country: "DE" },
    });
    expect(queryTransactions([both], { q: "4242" }).total).toBe(1);
  });
});

describe("queryTransactions: pagination", () => {
  const all = Array.from({ length: 5 }, (_, i) => makeTx({ id: `p${i + 1}` }));

  it("returns the requested page and the total before paging", () => {
    const result = queryTransactions(all, { page: 2, size: 2 });
    expect(ids(result.items)).toEqual(["p3", "p4"]);
    expect(result).toMatchObject({ page: 2, size: 2, total: 5 });
  });

  it("returns a short last page", () => {
    expect(ids(queryTransactions(all, { page: 3, size: 2 }).items)).toEqual([
      "p5",
    ]);
  });

  it("returns no items after the last page but keeps the total", () => {
    const result = queryTransactions(all, { page: 9, size: 2 });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(5);
  });

  it("uses defaults and caps the size at 100", () => {
    expect(queryTransactions(all, {}).size).toBe(50);
    expect(queryTransactions(all, { size: 5000 }).size).toBe(MAX_PAGE_SIZE);
  });

  it("falls back to page 1 for a bad page", () => {
    expect(queryTransactions(all, { page: 0 }).page).toBe(1);
    expect(queryTransactions(all, { page: 1.5 }).page).toBe(1);
  });

  it("keeps the order of the input", () => {
    expect(ids(queryTransactions(all, {}).items)).toEqual([
      "p1",
      "p2",
      "p3",
      "p4",
      "p5",
    ]);
  });
});
describe("queryTransactions: totals by currency", () => {
  const all = [
    makeTx({
      id: "payment-eur-1",
      type: "payment",
      parentId: null,
      amount: "1200",
      currency: "EUR",
    }),

    makeTx({
      id: "refund-eur-1",
      type: "refund",
      parentId: "payment-eur-1",
      amount: "200",
      currency: "EUR",
    }),

    makeTx({
      id: "payment-eur-2",
      type: "payment",
      parentId: null,
      amount: "800",
      currency: "EUR",
    }),

    makeTx({
      id: "payment-usd-1",
      type: "payment",
      parentId: null,
      amount: "300",
      currency: "USD",
    }),
  ];

  it("calculates totals across all pages and separates currencies and transaction types", () => {
    const result = queryTransactions(all, {
      page: 2,
      size: 1,
    });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(4);

    expect(result.totalsByCurrency).toEqual({
      EUR: {
        payments: "2000",
        refunds: "200",
      },
      USD: {
        payments: "300",
        refunds: "0",
      },
    });
  });

  it("applies status filters to aggregated totals", () => {
    const transactions = [
      ...all,
      makeTx({
        id: "pending-payment",
        type: "payment",
        parentId: null,
        status: "pending",
        amount: "500",
        currency: "EUR",
      }),
    ];

    const result = queryTransactions(transactions, {
      status: "pending",
    });

    expect(result.total).toBe(1);

    expect(result.totalsByCurrency).toEqual({
      EUR: {
        payments: "500",
        refunds: "0",
      },
    });
  });
});
describe("queryTransactions: transaction type", () => {
  it("returns only refunds when type is refund", () => {
    const payment = makeTx({
      id: "payment-1",
      type: "payment",
      parentId: null,
    });

    const refund = makeTx({
      id: "refund-1",
      type: "refund",
      parentId: "payment-1",
    });

    const result = queryTransactions([payment, refund], { type: "refund" });

    expect(ids(result.items)).toEqual(["refund-1"]);
    expect(result.total).toBe(1);

    expect(result.totalsByCurrency).toMatchObject({
      EUR: {
        payments: "0",
        refunds: "1000",
      },
    });
  });
});