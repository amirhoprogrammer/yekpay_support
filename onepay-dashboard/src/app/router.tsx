import { createBrowserRouter } from "react-router-dom";

import MainLayout from "../components/layout/MainLayout";

import {
  DashboardRoute,
  TransactionsRoute,
  TransactionDetailsRoute,
  RefundsRoute,
} from "./RoutePages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,

    children: [
      {
        index: true,
        element: <DashboardRoute />,
      },
      {
        path: "transactions",
        element: <TransactionsRoute />,
      },
      {
        path: "transactions/:id",
        element: <TransactionDetailsRoute />,
      },
      {
        path: "refunds",
        element: <RefundsRoute />,
      },
    ],
  },
]);
