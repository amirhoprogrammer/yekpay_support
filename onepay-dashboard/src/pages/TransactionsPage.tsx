
import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";
import StatusBadge from "../features/transactions/components/StatusBadge";

import { useTransactionFilters } from "../features/transactions/hooks/useTransactionFilters";
import { useTransactions } from "../features/transactions/hooks/useTransactions";

import {
  KNOWN_STATUSES,
  statusConfig,
} from "../features/transactions/utils/statusConfig";

import { cn } from "../utils/cn";
import { getErrorMessage } from "../utils/errorMessage";
import { formatIranTime } from "../utils/iranTime";
import { formatMoney } from "../utils/money";

export default function TransactionsPage() {
  const navigate = useNavigate();

  const {
    searchInput,
    setSearchInput,
    statuses,
    toggleStatus,
    page,
    setPage,
    params,
  } = useTransactionFilters();

  const {
    data,
    error,
    isPending,
    isError,
    isPlaceholderData,
    refetch,
  } = useTransactions(params);

  // Calculate pages using the actual page size returned by the API.
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.size))
    : 1;

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">تراکنش‌های امروز</h2>

      {/* Search */}
      <input
        type="search"
        aria-label="جستجوی تراکنش‌ها"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        placeholder="شماره سفارش، ایمیل یا ۴ رقم آخر کارت"
        className="mt-6 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500"
      />

      {/* Status filter */}
      <div className="mt-3 flex flex-wrap gap-2">
        {KNOWN_STATUSES.map((status) => {
          const active = statuses.includes(status);

          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(status)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                active
                  ? "border-slate-800 bg-slate-800 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              )}
            >
              {statusConfig[status].label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {isPending && (
        <p className="mt-8 text-slate-500" role="status">
          در حال بارگذاری…
        </p>
      )}

      {/* Error */}
      {isError && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-red-800">{getErrorMessage(error)}</p>

          <Button className="mt-3" variant="outline" onClick={() => refetch()}>
            تلاش دوباره
          </Button>
        </div>
      )}

      {data && (
        <>
          {/* Transaction count */}
          <p className="mt-6 text-sm text-slate-500">
            {data.total.toLocaleString("fa-IR")} تراکنش
          </p>

          {/* Aggregated totals */}
          <section
            className={cn(
              "mt-4 rounded-xl border border-slate-200 bg-white p-4",
              isPlaceholderData && "opacity-60"
            )}
            aria-busy={isPlaceholderData}
          >
            <div>
              <h3 className="font-semibold text-slate-800">
                جمع مبالغ تراکنش‌ها
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                مجموع تمام نتایج فیلترشده، به تفکیک ارز
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Object.entries(data.totalsByCurrency)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([currency, totals]) => (
                  <div
                    key={currency}
                    className="rounded-lg border border-slate-200 p-3"
                  >
                    <h4 className="font-bold text-slate-800">{currency}</h4>

                    <div className="mt-3 space-y-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          مجموع پرداخت‌ها
                        </p>

                        <p
                          className="mt-1 font-semibold text-slate-800"
                          dir="ltr"
                        >
                          {formatMoney(totals.payments, currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          مجموع بازگشت وجه
                        </p>

                        <p
                          className="mt-1 font-semibold text-slate-800"
                          dir="ltr"
                        >
                          {formatMoney(totals.refunds, currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </section>
          {/* Transaction list */}
          {data.items.length === 0 ? (
            <p className="mt-8 text-slate-500">تراکنشی پیدا نشد.</p>
          ) : (
            <div
              aria-busy={isPlaceholderData}
              className={cn(
                "mt-3 space-y-3",
                isPlaceholderData && "opacity-60"
              )}
            >
              {data.items.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={transaction.status} />

                      {transaction.type === "refund" && (
                        <span className="text-xs text-slate-500">
                          بازگشت وجه
                        </span>
                      )}

                      <span className="text-xs text-slate-400">
                        {formatIranTime(transaction.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 font-semibold text-slate-800" dir="ltr">
                      {formatMoney(transaction.amount, transaction.currency)}
                    </p>

                    <p
                      className="mt-1 truncate text-sm text-slate-600"
                      dir="ltr"
                    >
                      {transaction.customer.email}
                    </p>

                    <p className="mt-1 text-xs text-slate-500" dir="ltr">
                      {transaction.orderId} · **** {transaction.card.last4}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() =>
                      navigate(
                        `/transactions/${
                          transaction.parentId ?? transaction.id
                        }`
                      )
                    }
                  >
                    جزئیات
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="mt-6 flex items-center justify-between">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              قبلی
            </Button>

            <span className="text-sm text-slate-600">
              صفحه {page.toLocaleString("fa-IR")} از{" "}
              {totalPages.toLocaleString("fa-IR")}
            </span>

            <Button
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              بعدی
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
