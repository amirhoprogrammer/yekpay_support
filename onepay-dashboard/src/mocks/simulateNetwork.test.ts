import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mockConfig } from "./config";
import {
  checkApiRateLimit,
  resetApiRateLimitForTests,
} from "./simulateNetwork";

const originalRateLimit = {
  ...mockConfig.rateLimit,
};

describe("API rate limiter configuration", () => {
  beforeEach(() => {
    Object.assign(mockConfig.rateLimit, {
      maxRequests: 2,
      windowMs: 1000,
    });

    vi.spyOn(Date, "now").mockReturnValue(1000);

    resetApiRateLimitForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();

    Object.assign(mockConfig.rateLimit, originalRateLimit);

    resetApiRateLimitForTests();
  });

  it("blocks requests after reaching the configured limit", () => {
    expect(checkApiRateLimit()).toBeUndefined();
    expect(checkApiRateLimit()).toBeUndefined();

    const blocked = checkApiRateLimit();

    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("Retry-After")).toBe("1");
  });

  it("recreates the limiter when configuration changes", () => {
    expect(checkApiRateLimit()).toBeUndefined();
    expect(checkApiRateLimit()).toBeUndefined();

    // Change configuration after the limiter was initialized.
    mockConfig.rateLimit.maxRequests = 1;

    // A fresh limiter should be created.
    expect(checkApiRateLimit()).toBeUndefined();

    // The next request should be blocked.
    const blocked = checkApiRateLimit();

    expect(blocked?.status).toBe(429);
  });
});
