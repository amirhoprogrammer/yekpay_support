import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";
import StatusBadge from "../features/transactions/components/StatusBadge";

import { useTransactions } from "../features/transactions/hooks/useTransactions";

import { formatIranTime, getIranDayRange } from "../utils/iranTime";
import { formatMoney } from "../utils/money";
import { getErrorMessage } from "../utils/errorMessage";

export default function DashboardPage() {
  const navigate = useNavigate();

  const { from, to } = getIranDayRange();

  const { data, error, isPending, isError, refetch } = useTransactions({
    from,
    to,
    page: 1,
    size: 5,
  });

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">داشبورد</h2>

      <p className="mt-2 text-sm text-slate-500">
        خلاصه عملکرد پذیرنده در امروز
      </p>

      {isPending && (
        <p className="mt-8 text-slate-500" role="status">
          در حال دریافت اطلاعات...
        </p>
      )}

      {isError && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-red-700">{getErrorMessage(error)}</p>

          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            تلاش دوباره
          </Button>
        </div>
      )}

      {data && (
        <>
          {/* Main statistics */}
          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">تعداد کل تراکنش‌ها</p>

              <p className="mt-3 text-2xl font-bold text-slate-800">
                {data.total.toLocaleString("fa-IR")}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                تعداد ارزهای مورد استفاده
              </p>

              <p className="mt-3 text-2xl font-bold text-slate-800">
                {Object.keys(data.totalsByCurrency).length.toLocaleString(
                  "fa-IR"
                )}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                تراکنش‌های نمایش‌داده‌شده
              </p>

              <p className="mt-3 text-2xl font-bold text-slate-800">
                {data.items.length.toLocaleString("fa-IR")}
              </p>
            </div>
          </section>

          {/* Currency totals */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-800">
              خلاصه مبالغ بر اساس ارز
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              مجموع پرداخت‌ها و Refundها به تفکیک ارز
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Object.entries(data.totalsByCurrency)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([currency, totals]) => (
                  <div
                    key={currency}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <h4 className="font-bold">{currency}</h4>

                    <p className="mt-3 text-xs text-slate-500">پرداخت‌ها</p>

                    <p className="mt-1 font-semibold" dir="ltr">
                      {formatMoney(totals.payments, currency)}
                    </p>

                    <p className="mt-3 text-xs text-slate-500">بازگشت وجه</p>

                    <p className="mt-1 font-semibold" dir="ltr">
                      {formatMoney(totals.refunds, currency)}
                    </p>
                  </div>
                ))}
            </div>
          </section>

          {/* Recent transactions */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-800">آخرین تراکنش‌ها</h3>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/transactions")}
              >
                مشاهده همه
              </Button>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {data.items.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={transaction.status} />

                      <span className="text-xs text-slate-400">
                        {transaction.type === "refund"
                          ? "بازگشت وجه"
                          : "پرداخت"}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-medium" dir="ltr">
                      {transaction.orderId}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatIranTime(transaction.createdAt)}
                    </p>
                  </div>

                  <div className="text-left">
                    <p className="font-semibold" dir="ltr">
                      {formatMoney(transaction.amount, transaction.currency)}
                    </p>

                    <button
                      type="button"
                      className="mt-2 text-xs text-indigo-600 hover:underline"
                      onClick={() =>
                        navigate(
                          `/transactions/${
                            transaction.parentId ?? transaction.id
                          }`
                        )
                      }
                    >
                      مشاهده جزئیات
                    </button>
                  </div>
                </div>
              ))}

              {data.items.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-500">
                  هنوز تراکنشی ثبت نشده است.
                </p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
