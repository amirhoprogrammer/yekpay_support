import { useState } from "react";
import { isAxiosError } from "axios";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import Button from "../../../components/ui/Button";

import type { PaymentTransaction } from "../../transactions/types/transaction";

import { useCreateRefund } from "../hooks/useCreateRefund";

import {
  getCurrencyExponent,
  minorToDecimalString,
  decimalToMinorString,
  formatMoney,
} from "../../../utils/money";

import { getErrorMessage } from "../../../utils/errorMessage";

import type { CreateRefundBody } from "../types/refundApi";

const refundSchema = z.object({
  amount: z.string().trim().min(1, "مبلغ بازگشت وجه را وارد کنید."),
  reason: z.string().trim().min(1, "دلیل بازگشت وجه را وارد کنید."),
});

type RefundFormValues = z.infer<typeof refundSchema>;

interface RefundFormProps {
  payment: PaymentTransaction;
  refundableAmount: bigint;
}

interface RefundAttempt {
  body: CreateRefundBody;
  idempotencyKey: string;
}

type Feedback = {
  type: "success" | "error" | "warning";
  message: string;
};

function isAmbiguousRefundError(error: unknown): boolean {
  if (!isAxiosError(error)) return true;

  const status = error.response?.status;

  // The server might have registered the refund before
  // the response was lost or timed out.
  return status === undefined || status === 504 || status >= 500;
}

export default function RefundForm({
  payment,
  refundableAmount,
}: RefundFormProps) {
  const mutation = useCreateRefund(payment.id);

  const [uncertainAttempt, setUncertainAttempt] =
    useState<RefundAttempt | null>(null);

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<RefundFormValues>({
    resolver: zodResolver(refundSchema),
    defaultValues: {
      amount: "",
      reason: "",
    },
  });

  const exponent = getCurrencyExponent(payment.currency);

  const fullAmount = minorToDecimalString(
    refundableAmount.toString(),
    exponent
  );

  const disabled = mutation.isPending || uncertainAttempt !== null;

  async function executeRefund(attempt: RefundAttempt, isRetry = false) {
    setFeedback(null);

    try {
      const refund = await mutation.mutateAsync(attempt);

      reset();
      setUncertainAttempt(null);

      setFeedback({
        type: "success",
        message: `درخواست بازگشت وجه با وضعیت ${refund.status} ثبت شد.`,
      });
    } catch (error) {
      if (isRetry || isAmbiguousRefundError(error)) {
        // Keep exactly the same body and key.
        // Never create a new key for an uncertain request.
        setUncertainAttempt(attempt);

        setFeedback({
          type: "warning",
          message:
            "هنوز نتیجه درخواست مشخص نیست. ممکن است بازگشت وجه ثبت شده باشد. برای جلوگیری از ثبت تکراری، فقط با همان درخواست دوباره تلاش کنید.",
        });

        return;
      }

      setFeedback({
        type: "error",
        message: getErrorMessage(error),
      });
    }
  }

  async function onSubmit(values: RefundFormValues) {
    if (uncertainAttempt) return;

    let amountMinor: bigint;

    try {
      amountMinor = BigInt(decimalToMinorString(values.amount, exponent));
    } catch {
      setError("amount", {
        type: "validate",
        message: `مبلغ را با حداکثر ${exponent} رقم اعشار وارد کنید.`,
      });

      return;
    }

    if (amountMinor <= 0n) {
      setError("amount", {
        type: "validate",
        message: "مبلغ باید بیشتر از صفر باشد.",
      });

      return;
    }

    if (amountMinor > refundableAmount) {
      setError("amount", {
        type: "validate",
        message: "مبلغ واردشده بیشتر از مبلغ قابل بازگشت است.",
      });

      return;
    }

    const body: CreateRefundBody = {
      amount: amountMinor.toString(),
      reason: values.reason.trim(),
    };

    await executeRefund({
      body,
      idempotencyKey: crypto.randomUUID(),
    });
  }

  async function retryRefund() {
    if (!uncertainAttempt || mutation.isPending) return;

    await executeRefund(uncertainAttempt, true);
  }

  return (
    <div className="mt-4">
      <div className="rounded-lg bg-slate-50 p-3">
        <p className="text-sm text-slate-500">حداکثر مبلغ قابل بازگشت</p>

        <p className="mt-1 text-lg font-bold text-emerald-700" dir="ltr">
          {formatMoney(refundableAmount.toString(), payment.currency)}
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={[
            "mt-4 rounded-lg border p-3 text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : feedback.type === "warning"
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-red-200 bg-red-50 text-red-800",
          ].join(" ")}
        >
          {feedback.message}
        </div>
      )}

      {uncertainAttempt && (
        <div className="mt-4">
          <Button
            variant="primary"
            className="w-full"
            disabled={mutation.isPending}
            onClick={retryRefund}
          >
            {mutation.isPending
              ? "در حال بررسی درخواست..."
              : "تلاش مجدد امن با همان درخواست"}
          </Button>
        </div>
      )}

      <form className="mt-5 space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <fieldset disabled={disabled} className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="refund-amount"
                className="text-sm font-medium text-slate-700"
              >
                مبلغ بازگشت وجه ({payment.currency})
              </label>

              <button
                type="button"
                className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
                onClick={() =>
                  setValue("amount", fullAmount, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              >
                استفاده از کل مبلغ
              </button>
            </div>

            <input
              id="refund-amount"
              type="text"
              inputMode="decimal"
              dir="ltr"
              placeholder={`مثلاً ${fullAmount}`}
              {...register("amount")}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              aria-invalid={Boolean(errors.amount)}
            />

            {errors.amount && (
              <p className="mt-1 text-sm text-red-600">
                {errors.amount.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="refund-reason"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              دلیل بازگشت وجه
            </label>

            <textarea
              id="refund-reason"
              rows={3}
              {...register("reason")}
              placeholder="دلیل بازگشت وجه را بنویسید..."
              className="w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              aria-invalid={Boolean(errors.reason)}
            />

            {errors.reason && (
              <p className="mt-1 text-sm text-red-600">
                {errors.reason.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="danger"
            className="w-full"
            disabled={disabled}
          >
            {mutation.isPending ? "در حال ثبت بازگشت وجه..." : "ثبت بازگشت وجه"}
          </Button>
        </fieldset>
      </form>

      <p className="mt-3 text-xs leading-6 text-slate-500">
        مبلغ واردشده به واحد اصلی ارز است. بازگشت وجه ممکن است ابتدا در وضعیت
        انتظار قرار بگیرد و سپس موفق یا ناموفق شود.
      </p>
    </div>
  );
}
