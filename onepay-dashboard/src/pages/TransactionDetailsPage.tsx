import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";

const transactions = [
  {
    id: "1001",
    amount: 2500000,
    customer: "علی رضایی",
  },
  {
    id: "1002",
    amount: 1800000,
    customer: "محمد احمدی",
  },
  {
    id: "1003",
    amount: 4200000,
    customer: "سارا محمدی",
  },
  {
    id: "1004",
    amount: 4200000,
    customer: "احمد دبستانی",
  },
];

export default function TransactionsPage() {
  const navigate = useNavigate();

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">تراکنش‌ها</h2>

      <div className="mt-6 space-y-4">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <p className="font-semibold text-slate-800">
                {transaction.customer}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                شناسه: {transaction.id}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                مبلغ: {transaction.amount.toLocaleString("fa-IR")} تومان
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
