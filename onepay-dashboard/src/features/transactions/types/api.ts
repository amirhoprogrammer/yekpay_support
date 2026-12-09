import type { Transaction } from "./transaction";

// Query parameters of GET /transactions (what the UI sends)
export interface TransactionListParams {
  from?: string; // ISO 8601, included
  to?: string; // ISO 8601, NOT included
  status?: string[]; // empty or missing = all statuses
  q?: string;
  page?: number; // starts from 1
  size?: number; // max 100
}

// Response of GET /transactions
export interface TransactionListResponse {
  items: Transaction[];
  page: number;
  size: number;
  total: number;
}
