import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";

import type { Transaction } from "../features/transactions/types/transaction";

const transactions: Transaction[] = [
  {
    id: "1001",
    orderId: "ORD-1001",
    customerEmail: "ali@example.com",
    cardLastFour: "1234",
    amount: 2500000,
    currency: "IRR",
    status: "success",
    createdAt: "2026-12-07T10:30:00Z",
  },
  {
    id: "1002",
    orderId: "ORD-1002",
    customerEmail: "mohammad@example.com",
    cardLastFour: "5678",
    amount: 1800000,
    currency: "IRR",
    status: "pending",
    createdAt: "2026-12-07T11:00:00Z",
  },
  {
    id: "1003",
    orderId: "ORD-1003",
    customerEmail: "sara@example.com",
    cardLastFour: "9012",
    amount: 4200000,
    currency: "IRR",
    status: "failed",
    createdAt: "2026-12-07T12:00:00Z",
  },
  {
    id: "1004",
    orderId: "ORD-1004",
    customerEmail: "reza@example.com",
    cardLastFour: "3456",
    amount: 3200000,
    currency: "IRR",
    status: "success",
    createdAt: "2026-12-07T13:00:00Z",
  },
  {
    id: "1005",
    orderId: "ORD-1005",
    customerEmail: "reza@mohamadi.com",
    cardLastFour: "1563",
    amount: 6400000,
    currency: "IRR",
    status: "success",
    createdAt: "2025-12-07T13:00:00Z",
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
                {transaction.customerEmail}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                شناسه: {transaction.id}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                مبلغ: {transaction.amount.toLocaleString("fa-IR")} تومان
              </p>

              <p className="mt-1 text-sm text-slate-500">
                کارت: **** **** **** {transaction.cardLastFour}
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
