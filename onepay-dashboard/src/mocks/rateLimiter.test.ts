import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimiter";

describe("createRateLimiter", () => {
  it("allows 5 requests in one second and blocks the 6th", () => {
    const check = createRateLimiter(5, 1000);

    for (let i = 0; i < 5; i++) {
      expect(check(1000 + i).allowed).toBe(true);
    }

    const sixth = check(1005);
    expect(sixth.allowed).toBe(false);
    expect(sixth.retryAfterSeconds).toBe(1);
  });

  it("allows requests again after the window has passed", () => {
    const check = createRateLimiter(5, 1000);
    for (let i = 0; i < 5; i++) check(1000);

    expect(check(1500).allowed).toBe(false);
    expect(check(2000).allowed).toBe(true);
  });

  it("does not count blocked requests", () => {
    const check = createRateLimiter(2, 1000);
    check(0);
    check(0);
    check(100); // blocked
    check(200); // blocked

    expect(check(1000).allowed).toBe(true);
  });

  it("resets the rate limiter state", () => {
    const check = createRateLimiter(1, 1000);

    expect(check(1000).allowed).toBe(true);
    expect(check(1001).allowed).toBe(false);

    check.reset();

    expect(check(1001).allowed).toBe(true);
  });
});
