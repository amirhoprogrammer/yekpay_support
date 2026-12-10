import { isAxiosError } from "axios";

// Short Persian messages for API errors.
export function getErrorMessage(error: unknown): string {
  if (!isAxiosError(error)) {
    return "خطای ناشناخته‌ای رخ داد.";
  }

  if (!error.response) {
    return "ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.";
  }

  const status = error.response.status;

  const responseData = error.response.data as { code?: unknown } | undefined;

  const code =
    typeof responseData?.code === "string" ? responseData.code : undefined;

  switch (code) {
    case "MISSING_IDEMPOTENCY_KEY":
    case "INVALID_JSON":
    case "INVALID_BODY":
      return "اطلاعات ارسالی معتبر نیست.";

    case "NOT_FOUND":
      return "تراکنش موردنظر پیدا نشد.";

    case "NOT_REFUNDABLE":
      return "این تراکنش قابلیت بازگشت وجه ندارد.";

    case "INVALID_AMOUNT":
      return "مبلغ بازگشت وجه معتبر نیست.";

    case "INVALID_REASON":
      return "دلیل بازگشت وجه را وارد کنید.";

    case "AMOUNT_EXCEEDS_REFUNDABLE":
      return "مبلغ واردشده بیشتر از مبلغ قابل بازگشت است.";

    case "IDEMPOTENCY_KEY_REUSED":
      return "این شناسه درخواست قبلاً با اطلاعات متفاوت استفاده شده است.";

    case "RATE_LIMITED":
      return "تعداد درخواست‌ها زیاد است. چند لحظه صبر کنید.";

    case "GATEWAY_TIMEOUT":
      return "پاسخ سرور به‌موقع دریافت نشد. ممکن است درخواست ثبت شده باشد.";
  }

  if (status === 400) {
    return "درخواست ارسالی معتبر نیست.";
  }

  if (status === 404) {
    return "اطلاعات موردنظر پیدا نشد.";
  }

  if (status === 409) {
    return "تداخل در ثبت درخواست رخ داده است.";
  }

  if (status === 422) {
    return "اطلاعات ارسالی قابل پردازش نیست.";
  }

  if (status === 429) {
    return "تعداد درخواست‌ها زیاد است. چند لحظه صبر کنید.";
  }

  if (status === 504) {
    return "زمان پاسخ سرور به پایان رسید. نتیجه درخواست نامشخص است.";
  }

  if (status >= 500) {
    return "سرور مشکل دارد. دوباره تلاش کنید.";
  }

  return "خطای ناشناخته‌ای رخ داد.";
}
