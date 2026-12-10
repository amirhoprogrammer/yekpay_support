import { addTransaction } from "./db";
import { generateTransactions } from "../features/transactions/data/transactionGenerator";

let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Creates a new successful payment using the existing
 * transaction generator as the data template.
 */
function createLivePayment() {
  const now = new Date();

  const generated = generateTransactions(1, {
    seed: now.getTime(),
    now,
  });

  const payment = generated.payments[0];

  return {
    ...payment,
    id: `tx_live_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`,
    type: "payment" as const,
    parentId: null,
    status: "succeeded" as const,
    createdAt: now.toISOString(),
    orderId: `LIVE-${now.getTime()}`,
    description: "Live merchant payment",
  };
}

function scheduleNext(): void {
  if (!running) return;

  timer = setTimeout(() => {
    if (!running) return;

    const payment = createLivePayment();

    addTransaction(payment);

    scheduleNext();
  }, randomBetween(5000, 15000));
}

/**
 * Starts the mock transaction producer.
 * Calling it multiple times does not create multiple timers.
 */
export function startLiveTransactions(): void {
  if (running) return;

  running = true;
  scheduleNext();
}

/**
 * Stops the producer.
 * Useful in tests and development.
 */
export function stopLiveTransactions(): void {
  running = false;

  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}
