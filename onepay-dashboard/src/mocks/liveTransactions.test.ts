import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAllTransactions, resetDb } from "./db";

import {
  startLiveTransactions,
  stopLiveTransactions,
} from "./liveTransactions";

describe("liveTransactions", () => {
  beforeEach(() => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-12-10T12:00:00.000Z"));

    vi.spyOn(Math, "random").mockReturnValue(0);

    resetDb();
  });

  afterEach(() => {
    stopLiveTransactions();
    vi.useRealTimers();
    vi.restoreAllMocks();
    resetDb();
  });

  it("adds a new successful payment after the scheduled delay", async () => {
    const initialCount = getAllTransactions().length;

    startLiveTransactions();

    expect(getAllTransactions()).toHaveLength(initialCount);

    await vi.advanceTimersByTimeAsync(5000);

    expect(getAllTransactions()).toHaveLength(initialCount + 1);

    const latest = getAllTransactions()[0];

    expect(latest.type).toBe("payment");
    expect(latest.status).toBe("succeeded");
    expect(latest.id).toMatch(/^tx_live_/);
    expect(latest.orderId).toMatch(/^LIVE-/);
  });

  it("does not start multiple producers when called repeatedly", async () => {
    const initialCount = getAllTransactions().length;

    startLiveTransactions();
    startLiveTransactions();
    startLiveTransactions();

    await vi.advanceTimersByTimeAsync(5000);

    expect(getAllTransactions()).toHaveLength(initialCount + 1);
  });
});
