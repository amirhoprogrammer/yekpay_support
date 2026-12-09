import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getTransactions } from "../../../services/transactionService";
import type { TransactionListParams } from "../types/api";
import { transactionKeys } from "./transactionKeys";

export function useTransactions(params: TransactionListParams) {
  return useQuery({
    // everything that changes the result must be in the key
    queryKey: transactionKeys.list(params),
    // TanStack gives a signal: Axios cancels the request if it is not needed anymore
    queryFn: ({ signal }) => getTransactions(params, signal),
    // keep showing the old page while the next one loads (no empty flash)
    placeholderData: keepPreviousData,
  });
}
