import { describe, expect, it } from "vitest";
import { formatMoney, getCurrencyExponent, minorToDecimalString } from "./money";

describe("getCurrencyExponent", () => {
  it("follows ISO 4217", () => {
    expect(getCurrencyExponent("JPY")).toBe(0);
    expect(getCurrencyExponent("EUR")).toBe(2);
    expect(getCurrencyExponent("KWD")).toBe(3);
  });

  it("falls back to 2 for an invalid code", () => {
    expect(getCurrencyExponent("no")).toBe(2);
  });
});

describe("minorToDecimalString", () => {
  it("places the decimal point by the currency digits", () => {
    expect(minorToDecimalString("125000", 2)).toBe("1250.00");
    expect(minorToDecimalString("434568", 3)).toBe("434.568");
    expect(minorToDecimalString("18000", 0)).toBe("18000");
  });

  it("pads small amounts", () => {
    expect(minorToDecimalString("5", 3)).toBe("0.005");
    expect(minorToDecimalString("0", 2)).toBe("0.00");
  });

  it("does not lose digits on huge amounts", () => {
    expect(minorToDecimalString("123456789012345678", 2)).toBe("1234567890123456.78");
  });

  it("rejects text that is not a whole number", () => {
    expect(() => minorToDecimalString("12.5", 2)).toThrow();
    expect(() => minorToDecimalString("-5", 2)).toThrow();
  });
});

describe("formatMoney", () => {
  it("shows the right number of decimals for each currency", () => {
    expect(formatMoney("18000", "JPY", "en-US")).toContain("18,000");
    expect(formatMoney("18000", "JPY", "en-US")).not.toContain(".");
    expect(formatMoney("125000", "EUR", "en-US")).toContain("1,250.00");
    expect(formatMoney("45250", "KWD", "en-US")).toContain("45.250");
  });

  it("falls back to the raw value for a bad amount", () => {
    expect(formatMoney("abc", "EUR", "en-US")).toBe("abc EUR");
  });
});
