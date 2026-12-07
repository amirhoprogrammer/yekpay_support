import { LayoutDashboard, Receipt, Wallet } from "lucide-react";

const menuItems = [
  {
    title: "داشبورد",
    icon: LayoutDashboard,
  },
  {
    title: "تراکنش‌ها",
    icon: Receipt,
  },
  {
    title: "بازگشت وجه",
    icon: Wallet,
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed right-0 top-0 h-screen w-64 border-l border-slate-200 bg-white p-5">
      <h2 className="mb-10 text-xl font-bold text-indigo-600">یک‌ پی</h2>
      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-right text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Icon size={20} />
              <span>{item.title}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
