// Iran has no daylight saving time since 2022: the offset is always +03:30
const IRAN_OFFSET = "+03:30";
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Today in Iran as an API range: `from` is included, `to` is NOT included.
 * Both are ISO strings in UTC.
 */
export function getIranDayRange(now: Date = new Date()): { from: string; to: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  const start = new Date(`${year}-${month}-${day}T00:00:00${IRAN_OFFSET}`).getTime();

  return {
    from: new Date(start).toISOString(),
    to: new Date(start + DAY_MS).toISOString(),
  };
}

// "13:30" in Iran time, with Persian digits
export function formatIranTime(iso: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
