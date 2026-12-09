// Statuses the app knows. Anything else (like "under_review") is shown as-is.
export const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  succeeded: { label: "موفق", className: "bg-emerald-100 text-emerald-800" },
  pending: { label: "در انتظار", className: "bg-amber-100 text-amber-800" },
  failed: { label: "ناموفق", className: "bg-red-100 text-red-800" },
  refunded: { label: "بازگشت کامل", className: "bg-sky-100 text-sky-800" },
  partially_refunded: {
    label: "بازگشت جزئی",
    className: "bg-indigo-100 text-indigo-800",
  },
};

export const KNOWN_STATUSES = Object.keys(statusConfig);

export const UNKNOWN_STATUS_CLASS = "bg-slate-100 text-slate-700";
