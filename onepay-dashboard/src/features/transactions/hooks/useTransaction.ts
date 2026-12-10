import { useQuery } from "@tanstack/react-query";

import { getTransaction } from "../../../services/transactionService";
import { transactionKeys } from "./transactionKeys";

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: transactionKeys.detail(id ?? ""),

    queryFn: ({ signal }) => {
      if (!id) {
        throw new Error("Transaction ID is required");
      }

      return getTransaction(id, signal);
    },

    enabled: Boolean(id),

    // Poll while at least one refund is pending.
    refetchInterval: (query) => {
      const data = query.state.data;

      if (!data || data.type !== "payment") {
        return false;
      }

      return data.refunds.some((refund) => refund.status === "pending")
        ? 3000
        : false;
    },

    refetchIntervalInBackground: false,
  });
}
