export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Sliding window limiter:
 * At most maxRequests calls in the last windowMs.
 */
export function createRateLimiter(maxRequests: number, windowMs: number) {
  let timestamps: number[] = [];

  const check = (now: number = Date.now()): RateLimitResult => {
    timestamps = timestamps.filter((time) => now - time < windowMs);

    if (timestamps.length >= maxRequests) {
      const waitMs = timestamps[0] + windowMs - now;

      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)),
      };
    }

    timestamps.push(now);

    return {
      allowed: true,
      retryAfterSeconds: 0,
    };
  };

  return Object.assign(check, {
    reset(): void {
      timestamps = [];
    },
  });
}
