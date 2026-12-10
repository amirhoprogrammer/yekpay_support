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
/**
 * Converts a user-entered decimal amount to minor currency units.
 *
 * Examples:
 * EUR: "12.50" -> "1250"
 * JPY: "18000" -> "18000"
 * KWD: "45.250" -> "45250"
 *
 * No floating-point arithmetic is used.
 */
export function decimalToMinorString(
  value: string,
  exponent: number
): string {
  if (
    !Number.isInteger(exponent) ||
    exponent < 0 ||
    exponent > 9
  ) {
    throw new RangeError("Invalid currency exponent");
  }

  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  const normalized = value
    .trim()
    .replace(/[۰-۹]/g, (digit) =>
      String(persianDigits.indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String(arabicDigits.indexOf(digit))
    )
    .replace(/٫/g, ".");

  const match = /^(\d+)(?:\.(\d+))?$/.exec(normalized);

  if (!match) {
    throw new RangeError("Invalid decimal amount");
  }

  const wholePart = match[1];
  const fractionalPart = match[2] ?? "";

  if (fractionalPart.length > exponent) {
    throw new RangeError("Too many decimal places");
  }

  const scale = 10n ** BigInt(exponent);

  const paddedFraction = fractionalPart.padEnd(exponent, "0");

  const fractionMinor =
    exponent === 0 || !paddedFraction
      ? 0n
      : BigInt(paddedFraction);

  const minorAmount =
    BigInt(wholePart) * scale + fractionMinor;

  return minorAmount.toString();
}
