export type CurrencyCode = string;

export type TransactionStatus =
  | "success"
  | "failed"
  | "pending"
  | "refunded"
  | "partially_refunded";

export interface Transaction {
  id: string;
  orderId: string;
  customerEmail: string;
  cardLastFour: string;

  amount: number;
  currency: CurrencyCode;

  status: TransactionStatus;

  createdAt: string;
}
