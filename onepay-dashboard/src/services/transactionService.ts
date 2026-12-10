import { api } from "./api";
import type {
  TransactionListParams,
  TransactionListResponse,
} from "../features/transactions/types/api";
import type { TransactionDetailsResponse } from "../features/transactions/types/transaction";

export async function getTransactions(
  params: TransactionListParams = {},
  signal?: AbortSignal
): Promise<TransactionListResponse> {
  const { status, q, ...rest } = params;

  const response = await api.get<TransactionListResponse>("/transactions", {
    params: {
      ...rest,
      // the API wants "succeeded,pending", not status[]=succeeded&status[]=pending
      status: status && status.length > 0 ? status.join(",") : undefined,
      q: q?.trim() || undefined,
    },
    signal,
  });

  return response.data;
}

export async function getTransaction(
  id: string,
  signal?: AbortSignal
): Promise<TransactionDetailsResponse> {
  const response = await api.get<TransactionDetailsResponse>(
    `/transactions/${encodeURIComponent(id)}`,
    { signal }
  );

  return response.data;
}
