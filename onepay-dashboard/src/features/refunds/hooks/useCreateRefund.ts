import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createRefund } from "../../../services/refundService";
import { transactionKeys } from "../../transactions/hooks/transactionKeys";

import type { CreateRefundBody } from "../types/refundApi";

export interface CreateRefundVariables {
  body: CreateRefundBody;
  idempotencyKey: string;
}

export function useCreateRefund(paymentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ body, idempotencyKey }: CreateRefundVariables) =>
      createRefund(paymentId, body, idempotencyKey),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: transactionKeys.detail(paymentId),
        }),

        queryClient.invalidateQueries({
          queryKey: transactionKeys.lists(),
        }),
      ]);
    },
  });
}
