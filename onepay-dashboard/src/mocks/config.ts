// Behaviour of the fake server.
// Tests and demos can change these values.

export const mockConfig = {
  // General network settings
  errorRate: 0.05,
  minDelayMs: 300,
  maxDelayMs: 10000,

  // API rate limiting
  rateLimit: {
    maxRequests: 5,
    windowMs: 1000,
  },

  // Refund simulation settings
  refund: {
    // Probability of a refund failing after processing
    failureRate: 0.1,

    // Time until a pending refund is settled
    settleMinMs: 10000,
    settleMaxMs: 30000,

    // Refund API response latency
    minDelayMs: 1000,
    maxDelayMs: 10000,

    // Simulated gateway timeout
    gatewayTimeoutMs: 8000,

    // Delay for validation errors and repeated requests
    quickDelayMs: 0,

    // Probability that a refund was registered despite a timeout
    timeoutRegisteredChance: 0.5,
  },
};
