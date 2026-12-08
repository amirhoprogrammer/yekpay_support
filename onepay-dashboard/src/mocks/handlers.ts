import { http, HttpResponse } from "msw/http";

export const handlers = [
  http.get("/api/v1/ping", () => HttpResponse.json({ ok: true })),
];
