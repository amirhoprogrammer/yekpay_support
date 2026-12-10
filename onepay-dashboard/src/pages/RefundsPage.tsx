import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";
import StatusBadge from "../features/transactions/components/StatusBadge";

import { useTransactions } from "../features/transactions/hooks/useTransactions";

import { getIranDayRange } from "../utils/iranTime";
import { formatIranTime } from "../utils/iranTime";
import { formatMoney } from "../utils/money";
import { getErrorMessage } from "../utils/errorMessage";

const PAGE_SIZE = 20;

export default function RefundsPage() {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);

  const { from, to } = getIranDayRange();

  const { data, error, isPending, isError, isPlaceholderData, refetch } =
    useTransactions({
      from,
      to,
      type: "refund",
      page,
      size: PAGE_SIZE,
    });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">بازگشت وجه</h2>

      <p className="mt-2 text-sm text-slate-500">
        فهرست بازگشت وجه‌های ثبت‌شده امروز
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
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {data.total.toLocaleString("fa-IR")} بازگشت وجه
            </p>
          </div>

          {data.items.length === 0 ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-slate-600">امروز بازگشت وجهی ثبت نشده است.</p>
            </div>
          ) : (
            <div
              className={`mt-4 space-y-3 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {data.items.map((refund) => (
                <div
                  key={refund.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={refund.status} />

                      <span className="text-xs text-slate-400">
                        {formatIranTime(refund.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 font-medium" dir="ltr">
                      {refund.orderId}
                    </p>

                    <p className="mt-1 text-sm text-slate-500" dir="ltr">
                      {refund.customer.email}
                    </p>

                    {refund.description && (
                      <p className="mt-1 text-sm text-slate-500">
                        {refund.description}
                      </p>
                    )}
                  </div>

                  <div className="text-left">
                    <p className="font-semibold" dir="ltr">
                      {formatMoney(refund.amount, refund.currency)}
                    </p>

                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => navigate(`/transactions/${refund.id}`)}
                    >
                      جزئیات
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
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
              onClick={() => setPage((current) => current + 1)}
            >
              بعدی
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
