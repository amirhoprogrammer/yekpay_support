export type RefundStatus = "pending" | "success" | "failed";

export interface Refund {
  id: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: RefundStatus;
  createdAt: string;
}
