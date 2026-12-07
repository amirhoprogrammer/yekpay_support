import { createBrowserRouter } from "react-router-dom";

import MainLayout from "../components/layout/MainLayout";


import TransactionsPage from "../pages/TransactionsPage";
import TransactionDetailsPage from "../pages/TransactionDetailsPage";
import RefundsPage from "../pages/RefundsPage";
import DashboardPage from "../pages/DashboardPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,

    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: "transactions",
        element: <TransactionsPage />,
      },
      {
        path: "transactions/:id",
        element: <TransactionDetailsPage />,
      },
      {
        path: "refunds",
        element: <RefundsPage />,
      },
    ],
  },
]);
