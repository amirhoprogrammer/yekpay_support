// Behaviour of the fake server. Tests and demos can change these values.
export const mockConfig = {
  errorRate: 0.05, // probability of an HTTP 500 (0 = never, 1 = always)
  minDelayMs: 300, // list and details answer between 300 ms and 2 s
  maxDelayMs: 2000,
  rateLimit: {
    maxRequests: 5, // more than 5 requests...
    windowMs: 1000, // ...in one second get an HTTP 429
  },
};
