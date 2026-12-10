import { NavLink } from "react-router-dom";

import { LayoutDashboard, Receipt, Wallet, X } from "lucide-react";

import { cn } from "../../utils/cn";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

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

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="بستن منو"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        id="main-sidebar"
        className={cn(
          "fixed right-0 top-0 z-50 h-dvh w-64 border-l border-slate-200 bg-white p-5 transition-transform duration-300 lg:translate-x-0",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
        aria-label="منوی اصلی"
      >
        <div className="mb-10 flex items-center justify-between">
          <h2 className="text-xl font-bold text-indigo-600">یک‌پی</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن منو"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-4 py-3 transition-colors",
                    isActive
                      ? "bg-indigo-50 font-semibold text-indigo-600"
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
    </>
  );
}
