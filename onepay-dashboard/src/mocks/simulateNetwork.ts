import { HttpResponse } from "msw/http";
import { delay } from "msw/utils/delay";
import { mockConfig } from "./config";
import { createRateLimiter } from "./rateLimiter";

let activeConfig = {
  maxRequests: mockConfig.rateLimit.maxRequests,
  windowMs: mockConfig.rateLimit.windowMs,
};

let checkRateLimit = createRateLimiter(
  activeConfig.maxRequests,
  activeConfig.windowMs
);

function syncRateLimiterConfig(): void {
  const { maxRequests, windowMs } = mockConfig.rateLimit;

  if (
    maxRequests !== activeConfig.maxRequests ||
    windowMs !== activeConfig.windowMs
  ) {
    activeConfig = { maxRequests, windowMs };

    checkRateLimit = createRateLimiter(maxRequests, windowMs);
  }
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Shared API rate limit check.
 * Used by both GET and POST handlers.
 */
export function checkApiRateLimit(): Response | undefined {
  syncRateLimiterConfig();

  const rate = checkRateLimit();

  if (!rate.allowed) {
    return HttpResponse.json(
      { code: "RATE_LIMITED" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  return undefined;
}

/**
 * Test helper: clears the shared rate limiter state.
 */
export function resetApiRateLimitForTests(): void {
  syncRateLimiterConfig();
  checkRateLimit.reset();
}

/**
 * Simulates a random internal server error.
 * Does not apply rate limiting or network delay.
 */
export function simulateInternalServerError(): Response | undefined {
  if (Math.random() < mockConfig.errorRate) {
    return HttpResponse.json(
      { code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }

  return undefined;
}

/**
 * Simulates network delay and internal server errors.
 */
export async function simulateNetwork(): Promise<Response | undefined> {
  const rateLimitFailure = checkApiRateLimit();

  if (rateLimitFailure) {
    return rateLimitFailure;
  }

  await delay(randomBetween(mockConfig.minDelayMs, mockConfig.maxDelayMs));

  return simulateInternalServerError();
}
