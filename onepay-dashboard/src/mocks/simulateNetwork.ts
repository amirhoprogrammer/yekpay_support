import { HttpResponse } from "msw/http";
import { delay } from "msw/utils/delay";
import { mockConfig } from "./config";
import { createRateLimiter } from "./rateLimiter";

const checkRateLimit = createRateLimiter(
  mockConfig.rateLimit.maxRequests,
  mockConfig.rateLimit.windowMs
);

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Behaves like a real, imperfect server.
 * Returns an error response when the request must fail, otherwise undefined
 * (after waiting a random time).
 */
export async function simulateNetwork(): Promise<Response | undefined> {
  // 1) Too many requests: answer immediately, like a real rate limiter
  const rate = checkRateLimit();
  if (!rate.allowed) {
    return HttpResponse.json(
      { code: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  // 2) Slow server
  await delay(randomBetween(mockConfig.minDelayMs, mockConfig.maxDelayMs));

  // 3) Random internal error
  if (Math.random() < mockConfig.errorRate) {
    return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return undefined;
}
