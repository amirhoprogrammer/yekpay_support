export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number; // 0 when allowed
}

/**
 * Sliding window limiter: at most `maxRequests` calls in the last `windowMs`.
 * `now` is a parameter so it can be tested without real time.
 */
export function createRateLimiter(maxRequests: number, windowMs: number) {
  let timestamps: number[] = [];

  return function check(now: number = Date.now()): RateLimitResult {
    timestamps = timestamps.filter((time) => now - time < windowMs);

    if (timestamps.length >= maxRequests) {
      const waitMs = timestamps[0] + windowMs - now;
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)),
      };
    }

    timestamps.push(now);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
