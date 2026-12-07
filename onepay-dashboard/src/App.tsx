import Button from "./components/ui/Button";

function App() {
  return (
    <main className="min-h-screen bg-slate-100 p-8 text-slate-900" dir="rtl">
      <h1 className="text-3xl font-bold text-indigo-600">پنل پذیرنده یک‌پی</h1>

      <div className="mt-8 flex flex-wrap gap-4">
        <Button variant="primary" size="lg">
          مشاهده تراکنش‌ها
        </Button>

        <Button variant="secondary">فیلتر</Button>

        <Button variant="outline">جزئیات</Button>

        <Button variant="ghost">انصراف</Button>

        <Button variant="danger">بازگشت وجه</Button>

        <Button variant="primary" disabled>
          غیرفعال
        </Button>
      </div>
    </main>
  );
}

export default App;
