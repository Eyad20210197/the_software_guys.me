import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import { createAuthenticationMiddleware, requestContext } from "../identity/identity.middleware.js";

const eventSchema = z.object({
  eventName: z.enum(["page_view", "inquiry_started", "project_view"]),
  locale: z.enum(["ar", "en"]),
  path: z.string().max(500), referrer: z.string().max(1000).optional(),
  utmSource: z.string().max(200).optional(), utmMedium: z.string().max(200).optional(),
  utmCampaign: z.string().max(200).optional(), anonymousId: z.string().min(16).max(100),
}).strict();
const rangeSchema = z.object({
  from: z.iso.date().optional(), to: z.iso.date().optional(),
}).strict();
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new ApiError(422, "VALIDATION_ERROR", "The request contains invalid fields.");
    error.issues = result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    throw error;
  }
  return result.data;
}
function dateRange(query, now = new Date()) {
  const to = query.to ? new Date(`${query.to}T00:00:00.000Z`) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : new Date(to.getTime() - 29 * 86400000);
  if (from > to || to.getTime() - from.getTime() > 365 * 86400000) throw new ApiError(422, "INVALID_DATE_RANGE", "Choose a date range of no more than 366 days.");
  return { from, to, toExclusive: new Date(to.getTime() + 86400000) };
}
export function createReportingRouter(service, identityService, { cookieName }) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(identityService, cookieName);
  router.post("/analytics/events", async (request, response) => {
    await service.capture(parse(eventSchema, request.body), requestContext(request));
    response.status(202).end();
  });
  router.get("/staff/reports/summary", authenticate, async (request, response) => {
    response.set("Cache-Control", "no-store");
    response.json({ data: { report: await service.summary(request.auth.user, dateRange(parse(rangeSchema, request.query))) } });
  });
  router.get("/staff/reports/export.csv", authenticate, async (request, response) => {
    const csv = await service.csv(request.auth.user, dateRange(parse(rangeSchema, request.query)));
    response.set({ "Cache-Control": "no-store", "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=softwareguys-report.csv" });
    response.send(`\uFEFF${csv}`);
  });
  return router;
}
