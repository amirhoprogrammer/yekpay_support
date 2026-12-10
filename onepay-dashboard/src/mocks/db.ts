import {
  initialPayments,
  initialRefunds,
} from "../features/transactions/data/transactions";
import type {
  RefundTransaction,
  Transaction,
} from "../features/transactions/types/transaction";

// A saved response for an Idempotency-Key
export interface StoredIdempotentResponse {
  requestHash: string; // fingerprint of the request body
  status: number;
  body: unknown;
}

// Newest first. ISO strings (same format) can be compared as plain text.
function byNewest(a: Transaction, b: Transaction): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.id < b.id ? 1 : -1;
}

// ---------------------------------------------------------------------------
// Private state: only the functions below may touch it
// ---------------------------------------------------------------------------

let transactions: Transaction[] = []; // payments + refunds, newest first
const byId = new Map<string, Transaction>();
const refundsByParent = new Map<string, RefundTransaction[]>();
const idempotencyStore = new Map<string, StoredIdempotentResponse>();

function index(transaction: Transaction): void {
  byId.set(transaction.id, transaction);

  if (transaction.type === "refund") {
    const list = refundsByParent.get(transaction.parentId) ?? [];
    list.push(transaction);
    refundsByParent.set(transaction.parentId, list);
  }
}

// Rebuild everything from the initial data (copies, so the seed stays clean)
export function resetDb(): void {
  transactions = [...initialPayments, ...initialRefunds]
    .map((transaction): Transaction => ({ ...transaction }))
    .sort(byNewest);

  byId.clear();
  refundsByParent.clear();
  idempotencyStore.clear();

  transactions.forEach(index);
}

resetDb();

// ---------------------------------------------------------------------------
// Public API used by the handlers
// ---------------------------------------------------------------------------

export function getAllTransactions(): readonly Transaction[] {
  return transactions;
}

export function getTransactionById(id: string): Transaction | undefined {
  return byId.get(id);
}

export function getRefundsOf(paymentId: string): readonly RefundTransaction[] {
  const refunds = refundsByParent.get(paymentId) ?? [];

  // Return a new array sorted by newest first.
  // Never mutate the internal database array.
  return [...refunds].sort(byNewest);
}

// New transactions are created "now", so they go to the top of the list
export function addTransaction(transaction: Transaction): void {
  transactions.unshift(transaction);
  index(transaction);
}

export function updateTransaction(
  id: string,
  changes: Partial<Pick<Transaction, "status">>
): void {
  const transaction = byId.get(id);
  if (transaction) Object.assign(transaction, changes);
}

export function getIdempotentResponse(
  key: string
): StoredIdempotentResponse | undefined {
  return idempotencyStore.get(key);
}

export function saveIdempotentResponse(
  key: string,
  response: StoredIdempotentResponse
): void {
  idempotencyStore.set(key, response);
}
