import { useNavigate, useParams } from "react-router-dom";

import Button from "../components/ui/Button";
import StatusBadge from "../features/transactions/components/StatusBadge";



import {
  getRefundableAmount,
  isRefundablePayment,
} from "../features/transactions/utils/refundable";

import { getErrorMessage } from "../utils/errorMessage";
import { formatIranTime } from "../utils/iranTime";
import { formatMoney } from "../utils/money";
import { useTransaction } from "../features/transactions/hooks/useTransaction";

export default function TransactionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, error, isPending, isError, refetch } = useTransaction(id);

  if (isPending) {
    return (
      <p className="mt-8 text-slate-500" role="status">
        در حال دریافت اطلاعات تراکنش...
      </p>
    );
  }

  if (isError) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-red-800">{getErrorMessage(error)}</p>

        <Button className="mt-4" variant="outline" onClick={() => refetch()}>
          تلاش دوباره
        </Button>
      </section>
    );
  }

  if (!data) {
    return <p className="mt-8 text-slate-500">تراکنش موردنظر پیدا نشد.</p>;
  }

  // A standalone refund links back to its original payment.
  if (data.type === "refund") {
    return (
      <div>
        <Button
          variant="ghost"
          onClick={() => navigate(`/transactions/${data.parentId}`)}
        >
          بازگشت به پرداخت اصلی
        </Button>

        <h2 className="mt-4 text-2xl font-bold text-slate-800">
          جزئیات بازگشت وجه
        </h2>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">وضعیت بازگشت وجه</p>
            <StatusBadge status={data.status} />
          </div>

          <div className="mt-5">
            <p className="text-sm text-slate-500">مبلغ بازگشت وجه</p>
            <p className="mt-1 text-xl font-bold" dir="ltr">
              {formatMoney(data.amount, data.currency)}
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">شناسه Refund</p>
              <p className="mt-1 break-all font-medium" dir="ltr">
                {data.id}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">شماره سفارش</p>
              <p className="mt-1 font-medium" dir="ltr">
                {data.orderId}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">تاریخ ثبت</p>
              <p className="mt-1 font-medium">
                {formatIranTime(data.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">پرداخت اصلی</p>
              <button
                type="button"
                className="mt-1 text-indigo-600 hover:underline"
                onClick={() => navigate(`/transactions/${data.parentId}`)}
                dir="ltr"
              >
                {data.parentId}
              </button>
            </div>
          </div>

          {data.description && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-sm text-slate-500">توضیحات</p>
              <p className="mt-1">{data.description}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  // From this point, TypeScript knows data is a Payment with refunds.
  const refundableAmount = getRefundableAmount(data, data.refunds);

  const canRefund = isRefundablePayment(data) && refundableAmount > 0n;

  return (
    <div>
      <Button variant="ghost" onClick={() => navigate("/transactions")}>
        بازگشت به تراکنش‌ها
      </Button>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-slate-800">جزئیات تراکنش</h2>

        <StatusBadge status={data.status} />
      </div>

      {/* Payment summary */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-800">اطلاعات پرداخت</h3>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">مبلغ پرداخت</p>
            <p className="mt-1 text-lg font-bold" dir="ltr">
              {formatMoney(data.amount, data.currency)}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">کارمزد</p>
            <p className="mt-1 font-semibold" dir="ltr">
              {formatMoney(data.fee, data.currency)}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">مبلغ قابل بازگشت</p>
            <p className="mt-1 text-lg font-bold text-emerald-700" dir="ltr">
              {formatMoney(refundableAmount.toString(), data.currency)}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">شناسه تراکنش</p>
            <p className="mt-1 break-all font-medium" dir="ltr">
              {data.id}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">شماره سفارش</p>
            <p className="mt-1 font-medium" dir="ltr">
              {data.orderId}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">زمان پرداخت</p>
            <p className="mt-1 font-medium">{formatIranTime(data.createdAt)}</p>
          </div>
        </div>
      </section>

      {/* Customer and card */}
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-800">اطلاعات مشتری</h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">نام مشتری</p>
            <p className="mt-1 font-medium">{data.customer.name}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">ایمیل</p>
            <p className="mt-1 font-medium" dir="ltr">
              {data.customer.email}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">کارت</p>
            <p className="mt-1 font-medium" dir="ltr">
              {data.card.brand.toUpperCase()} **** {data.card.last4}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">کشور کارت</p>
            <p className="mt-1 font-medium">{data.card.country}</p>
          </div>
        </div>

        {data.description && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-sm text-slate-500">توضیحات پرداخت</p>
            {/* break-words = wrap-break-word */}
            <p className="mt-1 wrap-break-word">{data.description}</p>
          </div>
        )}
      </section>

      {/* Previous refunds */}
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-slate-800">تاریخچه بازگشت وجه</h3>

          <span className="text-sm text-slate-500">
            {data.refunds.length.toLocaleString("fa-IR")} مورد
          </span>
        </div>

        {data.refunds.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500">
            هنوز بازگشت وجهی برای این پرداخت ثبت نشده است.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {data.refunds.map((refund) => (
              <div
                key={refund.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="min-w-0">
                  <StatusBadge status={refund.status} />

                  <p className="mt-2 text-sm text-slate-500">
                    {formatIranTime(refund.createdAt)}
                  </p>

                  {refund.description && (
                    <p className="mt-1 text-sm text-slate-600">
                      {refund.description}
                    </p>
                  )}
                </div>

                <div className="text-left">
                  <p className="font-semibold" dir="ltr">
                    {formatMoney(refund.amount, refund.currency)}
                  </p>

                  <button
                    type="button"
                    className="mt-1 text-xs text-indigo-600 hover:underline"
                    onClick={() => navigate(`/transactions/${refund.id}`)}
                  >
                    جزئیات Refund
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Refund eligibility */}
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-800">امکان بازگشت وجه</h3>

        {canRefund ? (
          <>
            <p className="mt-2 text-sm text-slate-600">
              این پرداخت قابلیت بازگشت وجه دارد.
            </p>

            <p className="mt-3 font-semibold text-emerald-700" dir="ltr">
              {formatMoney(refundableAmount.toString(), data.currency)}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            در حال حاضر امکان ثبت بازگشت وجه برای این پرداخت وجود ندارد.
          </p>
        )}
      </section>
    </div>
  );
}
