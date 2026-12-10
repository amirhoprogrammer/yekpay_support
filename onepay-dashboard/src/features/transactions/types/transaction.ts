export type CurrencyCode = string;

export type TransactionType = "payment" | "refund";

export type KnownTransactionStatus =
  | "succeeded"
  | "pending"
  | "failed"
  | "refunded"
  | "partially_refunded";

// Support future statuses from the API
export type TransactionStatus = KnownTransactionStatus | (string & {});

export interface Customer {
  name: string;
  email: string;
  country: string;
}

export interface Card {
  brand: string;
  last4: string;
  country: string;
}

export interface TransactionBase {
  id: string;
  status: TransactionStatus;

  amount: string;
  fee: string;
  currency: CurrencyCode;

  createdAt: string;
  orderId: string;

  customer: Customer;
  card: Card;

  description: string | null;
}

export interface PaymentTransaction extends TransactionBase {
  type: "payment";
  parentId: null;
}

export interface RefundTransaction extends TransactionBase {
  type: "refund";
  parentId: string;
}

export type Transaction = PaymentTransaction | RefundTransaction;

// Response of GET /transactions/:id
export type TransactionDetails = PaymentTransaction & {
  refunds: RefundTransaction[];
};

// The endpoint can return either a payment with its refunds
// or a standalone refund transaction.
export type TransactionDetailsResponse =
  | TransactionDetails
  | RefundTransaction;