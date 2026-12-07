import { NavLink } from "react-router-dom";

import { LayoutDashboard, Receipt, Wallet } from "lucide-react";

import { cn } from "../../utils/cn";

const menuItems = [
  {
    title: "داشبورد",
    path: "/",
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: "تراکنش‌ها",
    path: "/transactions",
    icon: Receipt,
  },
  {
    title: "بازگشت وجه",
    path: "/refunds",
    icon: Wallet,
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed right-0 top-0 h-screen w-64 border-l border-slate-200 bg-white p-5">
      <h2 className="mb-10 text-xl font-bold text-indigo-600">یک‌پی</h2>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-4 py-3 transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-600 font-semibold"
                    : "text-slate-600 hover:bg-slate-100"
                )
              }
            >
              <Icon size={20} />

              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
