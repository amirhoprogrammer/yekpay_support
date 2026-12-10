import { http, HttpResponse } from "msw/http";
import { getAllTransactions, getIdempotentResponse, getRefundsOf, getTransactionById } from "./db";
import { checkApiRateLimit, simulateInternalServerError, simulateNetwork } from "./simulateNetwork";
import {
  InvalidQueryError,
  queryTransactions,
} from "../utils/queryTransactions";
import { handleRefundRequest } from "./refundLogic";

// "*" lets the same handlers work in the browser and in tests
const API = "*/api/v1";

// "3" -> 3, missing -> undefined, "abc" -> NaN (the query function ignores it)
function toNumber(value: string | null): number | undefined {
  return value === null ? undefined : Number(value);
}

export const handlers = [
  // Health check: always works, no simulated problems
  http.get(`${API}/ping`, () => HttpResponse.json({ ok: true })),

  // Transactions list
  http.get(`${API}/transactions`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;

    const params = new URL(request.url).searchParams;

    try {
      const result = queryTransactions(getAllTransactions(), {
        from: params.get("from") ?? undefined,
        to: params.get("to") ?? undefined,
        status: params.get("status") ?? undefined,
        q: params.get("q") ?? undefined,
        page: toNumber(params.get("page")),
        size: toNumber(params.get("size")),
        type: params.get("type") as "payment" | "refund" | undefined,
      });

      return HttpResponse.json(result);
    } catch (error) {
      if (error instanceof InvalidQueryError) {
        return HttpResponse.json(
          { code: "INVALID_QUERY", message: error.message },
          { status: 400 }
        );
      }
      throw error;
    }
  }),

  // Transaction details (a payment also returns its refunds)
  http.get(`${API}/transactions/:id`, async ({ params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;

    const transaction = getTransactionById(String(params.id));
    if (!transaction) {
      return HttpResponse.json({ code: "NOT_FOUND" }, { status: 404 });
    }

    if (transaction.type === "payment") {
      return HttpResponse.json({
        ...transaction,
        refunds: getRefundsOf(transaction.id),
      });
    }

    return HttpResponse.json(transaction);
  }),

  // Create Refund
  http.post(`${API}/transactions/:id/refunds`, async ({ request, params }) => {
    // Check shared API rate limit before processing the request
    const rateLimitFailure = checkApiRateLimit();

    if (rateLimitFailure) {
      return rateLimitFailure;
    }
    // 1. Read Idempotency-Key
    const key = request.headers.get("Idempotency-Key");

    if (!key || !key.trim()) {
      return HttpResponse.json(
        { code: "MISSING_IDEMPOTENCY_KEY" },
        { status: 400 }
      );
    }

    // 2. Parse request body
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return HttpResponse.json({ code: "INVALID_JSON" }, { status: 400 });
    }

    // 3. Validate body structure
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return HttpResponse.json({ code: "INVALID_BODY" }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;

    // Preserve idempotency for previously registered requests.
    // Existing keys must replay the original response or return 409.
    if (!getIdempotentResponse(key)) {
      const serverError = simulateInternalServerError();

      if (serverError) {
        return serverError;
      }
    }
    
    // 4. Execute refund business logic
    const result = await handleRefundRequest({
      paymentId: String(params.id),
      key,
      amount: payload.amount,
      reason: payload.reason,
    });

    // 5. Convert MockResponse to HTTP Response
    return HttpResponse.json(result.body, {
      status: result.status,
      headers: result.replayed ? { "Idempotency-Replayed": "true" } : undefined,
    });
  }),
];
