import { lazy, Suspense } from "react";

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

export function DashboardRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DashboardPage />
    </Suspense>
  );
}

export function TransactionsRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <TransactionsPage />
    </Suspense>
  );
}

export function TransactionDetailsRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <TransactionDetailsPage />
    </Suspense>
  );
}

export function RefundsRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RefundsPage />
    </Suspense>
  );
}
