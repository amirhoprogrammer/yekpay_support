import { useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "./Header";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      <div className="min-h-screen min-w-0 lg:mr-64">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        <main className="min-w-0 p-3 sm:p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
