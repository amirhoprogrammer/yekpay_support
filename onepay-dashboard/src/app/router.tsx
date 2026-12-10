import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";

import MainLayout from "../components/layout/MainLayout";

const DashboardPage = lazy(() => import("../pages/DashboardPage"));

const TransactionsPage = lazy(() => import("../pages/TransactionsPage"));

const TransactionDetailsPage = lazy(
  () => import("../pages/TransactionDetailsPage")
);

const RefundsPage = lazy(() => import("../pages/RefundsPage"));

function PageLoader() {
  return (
    <div className="py-12 text-center text-sm text-slate-500" role="status">
      در حال بارگذاری صفحه...
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,

    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<PageLoader />}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: "transactions",
        element: (
          <Suspense fallback={<PageLoader />}>
            <TransactionsPage />
          </Suspense>
        ),
      },
      {
        path: "transactions/:id",
        element: (
          <Suspense fallback={<PageLoader />}>
            <TransactionDetailsPage />
          </Suspense>
        ),
      },
      {
        path: "refunds",
        element: (
          <Suspense fallback={<PageLoader />}>
            <RefundsPage />
          </Suspense>
        ),
      },
    ],
  },
]);
