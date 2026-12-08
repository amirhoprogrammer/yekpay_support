import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { initialPayments} from "../features/transactions/data/transactions";


export default function TransactionsPage() {
  const navigate = useNavigate();

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">تراکنش‌ها</h2>

      <div className="mt-6 space-y-4">
        {initialPayments.slice(0, 20).map((transaction) => (
          <div
            key={transaction.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <p className="font-semibold text-slate-800">
                {transaction.customer.email}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                شناسه: {transaction.id}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                مبلغ: {Number(transaction.amount).toLocaleString("fa-IR")} تومان
              </p>

              <p className="mt-1 text-sm text-slate-500">
                کارت: **** **** **** {transaction.card.last4}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate(`/transactions/${transaction.id}`)}
            >
              مشاهده جزئیات
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
