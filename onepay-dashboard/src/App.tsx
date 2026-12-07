import MainLayout from "./components/layout/MainLayout";
import Button from "./components/ui/Button";

function App() {
  return (
    <MainLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">داشبورد</h2>

        <p className="mt-2 text-sm text-slate-500">
          به پنل مدیریت پذیرنده یک‌پی خوش آمدید.
        </p>
      </div>

      <div className="flex flex-wrap gap-4">
        <Button variant="primary" size="lg">
          مشاهده تراکنش‌ها
        </Button>

        <Button variant="secondary">فیلتر</Button>

        <Button variant="outline">جزئیات</Button>

        <Button variant="danger">بازگشت وجه</Button>
      </div>
    </MainLayout>
  );
}

export default App;
