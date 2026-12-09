// Number of decimal digits of a currency (ISO 4217): JPY 0, USD 2, KWD 3
export function getCurrencyExponent(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2; // unknown currency code
  }
}

// "434568" with 3 digits -> "434.568". Only string work, no floating point.
export function minorToDecimalString(minor: string, exponent: number): string {
  if (!/^\d+$/.test(minor)) throw new RangeError(`Invalid amount: ${minor}`);

  const clean = minor.replace(/^0+(?=\d)/, ""); // "0005" -> "5"
  if (exponent === 0) return clean;

  const padded = clean.padStart(exponent + 1, "0");
  return `${padded.slice(0, -exponent)}.${padded.slice(-exponent)}`;
}

// For DISPLAY only. Never use the result for calculations.
export function formatMoney(minor: string, currency: string, locale = "fa-IR"): string {
  const exponent = getCurrencyExponent(currency);

  try {
    const decimal = minorToDecimalString(minor, exponent);

    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    }).format(Number(decimal));
  } catch {
    return `${minor} ${currency}`; // never break the page because of one bad value
  }
}
