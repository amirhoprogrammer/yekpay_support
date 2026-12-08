import type { Transaction } from "../features/transactions/types/transaction";


export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;

// Raw values, exactly as they come from the URL
export interface TransactionQuery {
  from?: string; // ISO 8601, inclusive
  to?: string; // ISO 8601, exclusive
  status?: string; // comma separated, empty = all
  q?: string;
  page?: number;
  size?: number;
}

export interface TransactionPage {
  items: Transaction[];
  page: number;
  size: number;
  total: number;
}

// The handler turns this error into an HTTP 400
export class InvalidQueryError extends Error {}

function parseDate(
  value: string | undefined,
  name: string
): number | undefined {
  if (!value) return undefined;

  const time = Date.parse(value);
  if (Number.isNaN(time)) {
    throw new InvalidQueryError(`Invalid "${name}" date: ${value}`);
  }
  return time;
}

function parseStatuses(value: string | undefined): Set<string> | undefined {
  const statuses = (value ?? "")
    .split(",")
    .map((status) => status.trim())
    .filter(Boolean);

  return statuses.length > 0 ? new Set(statuses) : undefined;
}

// Whole number >= 1, otherwise the fallback
function toPositiveInt(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && value! >= 1 ? value! : fallback;
}

function matchesSearch(transaction: Transaction, search: string): boolean {
  return (
    transaction.card.last4 === search || // exact: the user types all 4 digits
    transaction.orderId.toLowerCase().includes(search) ||
    transaction.customer.email.toLowerCase().includes(search)
  );
}

/**
 * Pure function: no HTTP, no MSW, no database.
 * `transactions` must already be sorted newest first; the order is kept.
 */
export function queryTransactions(
  transactions: readonly Transaction[],
  query: TransactionQuery = {}
): TransactionPage {
  const from = parseDate(query.from, "from");
  const to = parseDate(query.to, "to");
  const statuses = parseStatuses(query.status);
  const search = query.q?.trim().toLowerCase() || undefined;

  const page = toPositiveInt(query.page, 1);
  const size = Math.min(
    toPositiveInt(query.size, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  );

  const filtered = transactions.filter((transaction) => {
    const createdAt = Date.parse(transaction.createdAt);

    if (from !== undefined && createdAt < from) return false; // from is included
    if (to !== undefined && createdAt >= to) return false; // to is NOT included
    if (statuses && !statuses.has(transaction.status)) return false;
    if (search && !matchesSearch(transaction, search)) return false;

    return true;
  });

  const start = (page - 1) * size;

  return {
    items: filtered.slice(start, start + size),
    page,
    size,
    total: filtered.length,
  };
}
