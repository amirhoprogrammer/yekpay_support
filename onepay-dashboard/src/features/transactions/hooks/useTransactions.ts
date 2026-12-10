import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getTransactions } from "../../../services/transactionService";

import type { TransactionListParams } from "../types/api";

import { transactionKeys } from "./transactionKeys";

export function useTransactions(params: TransactionListParams) {
  return useQuery({
    // Everything that changes the result must be in the key.
    queryKey: transactionKeys.list(params),

    queryFn: ({ signal }) => getTransactions(params, signal),

    // Keep old data while the new page loads.
    placeholderData: keepPreviousData,

    // Check for new transactions every 5 seconds.
    refetchInterval: 5000,

    // Do not poll when the browser tab is in the background.
    refetchIntervalInBackground: false,
  });
}
