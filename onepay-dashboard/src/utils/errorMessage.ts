import { isAxiosError } from "axios";

// Short Persian message for the user
export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return "ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.";
    if (error.response.status === 429) return "تعداد درخواست‌ها زیاد است. چند لحظه صبر کنید.";
    if (error.response.status >= 500) return "سرور مشکل دارد. دوباره تلاش کنید.";
  }
  return "خطای ناشناخته‌ای رخ داد.";
}
