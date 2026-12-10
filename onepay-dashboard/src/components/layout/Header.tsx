import { Bell, UserCircle, Menu } from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="باز کردن منو"
          aria-controls="main-sidebar"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <h1 className="text-base font-bold text-slate-800 sm:text-lg">
          پنل پذیرنده
        </h1>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          aria-label="اعلان‌ها"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
        >
          <Bell size={21} />
        </button>

        <div className="flex items-center gap-2 text-slate-700">
          <UserCircle size={25} />

          <span className="hidden text-sm font-medium sm:inline">پذیرنده</span>
        </div>
      </div>
    </header>
  );
}
