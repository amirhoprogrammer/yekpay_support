import type {
  PaymentTransaction,
  RefundTransaction,
} from "../../transactions/types/transaction";

/**
 * Determines whether a payment can receive a refund.
 */
export function isRefundablePayment(payment: PaymentTransaction): boolean {
  return (
    payment.status === "succeeded" || payment.status === "partially_refunded"
  );
}

/**
 * Calculates how much money is still refundable.
 *
 * Pending and succeeded refunds reserve money.
 * Failed refunds do not reserve money.
 *
 * Amounts are stored in minor currency units.
 * BigInt prevents floating-point precision errors.
 */
export function getRefundableAmount(
  payment: PaymentTransaction,
  refunds: readonly RefundTransaction[]
): bigint {
  const paymentAmount = BigInt(payment.amount);

  const reservedAmount = refunds
    .filter((refund) => refund.status !== "failed")
    .reduce((sum, refund) => sum + BigInt(refund.amount), 0n);

  const refundableAmount = paymentAmount - reservedAmount;

  return refundableAmount > 0n ? refundableAmount : 0n;
}
