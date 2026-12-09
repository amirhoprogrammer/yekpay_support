import { describe, expect, it } from "vitest";
import { getIranDayRange } from "./iranTime";

describe("getIranDayRange", () => {
  it("starts at 00:00 Iran time (20:30 UTC of the previous day)", () => {
    const range = getIranDayRange(new Date("2026-12-08T10:00:00Z")); // 13:30 in Tehran
    expect(range.from).toBe("2026-12-07T20:30:00.000Z");
    expect(range.to).toBe("2026-12-08T20:30:00.000Z");
  });

  it("is already the next Iran day at 00:30 Tehran time", () => {
    const range = getIranDayRange(new Date("2026-12-07T21:00:00Z")); // 00:30 Dec 8
    expect(range.from).toBe("2026-12-07T20:30:00.000Z");
  });

  it("is still the previous Iran day at 23:59 Tehran time", () => {
    const range = getIranDayRange(new Date("2026-12-07T20:29:59Z")); // 23:59 Dec 7
    expect(range.from).toBe("2026-12-06T20:30:00.000Z");
    expect(range.to).toBe("2026-12-07T20:30:00.000Z");
  });

  it("covers exactly 24 hours", () => {
    const { from, to } = getIranDayRange(new Date("2026-06-15T12:00:00Z"));
    expect(Date.parse(to) - Date.parse(from)).toBe(24 * 60 * 60 * 1000);
  });
});
