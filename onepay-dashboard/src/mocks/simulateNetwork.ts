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
 * Shared API rate limit check.
 * Used by both GET and POST handlers.
 */
export function checkApiRateLimit(): Response | undefined {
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
  checkRateLimit.reset();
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

  if (Math.random() < mockConfig.errorRate) {
    return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
  }

  return undefined;
}
