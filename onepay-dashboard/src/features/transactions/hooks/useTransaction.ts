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
  });
}
