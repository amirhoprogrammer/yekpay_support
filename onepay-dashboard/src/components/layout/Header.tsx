import { Bell, UserCircle } from "lucide-react";

export default function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div>
        <h1 className="text-lg font-bold text-slate-800">پنل پذیرنده</h1>
      </div>

      <div className="flex items-center gap-5">
        <button
          type="button"
          className="text-slate-500 hover:text-indigo-600"
          aria-label="اعلان‌ها"
        >
          <Bell size={21} />
        </button>

        <div className="flex items-center gap-2 text-slate-700">
          <UserCircle size={25} />

          <span className="text-sm font-medium">پذیرنده</span>
        </div>
      </div>
    </header>
  );
}
