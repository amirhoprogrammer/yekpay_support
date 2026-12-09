import { QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        // 400, 404, 422...: the same request will fail again, do not retry.
        // 429 is the exception: it only means "wait a little".
        if (status !== undefined && status >= 400 && status < 500 && status !== 429) {
          return false;
        }

        // network error, timeout, 429, 5xx: two more attempts
        return failureCount < 2;
      },

      retryDelay: (attempt, error) => {
        // Server says how long to wait (in seconds)
        if (isAxiosError(error) && error.response?.status === 429) {
          const seconds = Number(error.response.headers["retry-after"]);
          if (Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
        }

        // Otherwise: 1s, 2s, 4s... (max 8s)
        return Math.min(1000 * 2 ** attempt, 8000);
      },
    },
  },
});
