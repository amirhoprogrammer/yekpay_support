import { api } from "./api";
import type { CreateRefundBody } from "../features/refunds/types/refundApi";
import type { RefundTransaction } from "../features/transactions/types/transaction";

export async function createRefund(
  paymentId: string,
  body: CreateRefundBody,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<RefundTransaction> {
  const response = await api.post<RefundTransaction>(
    `/transactions/${encodeURIComponent(paymentId)}/refunds`,
    body,
    { headers: { "Idempotency-Key": idempotencyKey }, signal },
  );

  return response.data;
}
