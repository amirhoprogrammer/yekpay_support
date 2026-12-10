import type { Transaction } from "./transaction";

// Query parameters of GET /transactions
export interface TransactionListParams {
  from?: string;
  to?: string;
  status?: string[];
  q?: string;
  page?: number;
  size?: number;
  type?: "payment" | "refund";
}

// Aggregated transaction amounts per currency.
// Amounts are strings in minor currency units.
export interface CurrencyTransactionTotals {
  payments: string;
  refunds: string;
}

export type TransactionTotalsByCurrency = Record<
  string,
  CurrencyTransactionTotals
>;

// Response of GET /transactions
export interface TransactionListResponse {
  items: Transaction[];
  page: number;
  size: number;
  total: number;

  // Totals are calculated before pagination,
  // using all records matching the active filters.
  totalsByCurrency: TransactionTotalsByCurrency;
}
