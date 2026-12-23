import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import {
  createAuthenticationMiddleware,
  requestContext,
} from "../identity/identity.middleware.js";

const localeSchema = z.object({ locale: z.enum(["ar", "en"]).default("en") });
const sourceSchema = z
  .object({
    sourcePath: z.string().max(500).optional(),
    referrer: z.string().max(1000).optional(),
    utmSource: z.string().max(200).optional(),
    utmMedium: z.string().max(200).optional(),
    utmCampaign: z.string().max(200).optional(),
    utmContent: z.string().max(200).optional(),
    utmTerm: z.string().max(200).optional(),
  })
  .strict()
  .default({});
const createSchema = z
  .object({
    locale: z.enum(["ar", "en"]),
    projectSlug: z.string().max(120).optional(),
    source: sourceSchema,
  })
  .strict();
const saveSchema = z
  .object({
    answers: z.record(
      z.string(),
      z.union([z.string().max(10000), z.boolean(), z.number()]),
    ),
    source: sourceSchema,
  })
  .strict();
const submitSchema = z
  .object({
    answers: z.record(
      z.string(),
      z.union([z.string().max(10000), z.boolean(), z.number()]),
    ),
  })
  .strict();
const quickCallbackSchema = z
  .object({
    contactName: z.string().max(120),
    phone: z.string().max(40),
    note: z.string().max(500).optional(),
    locale: z.enum(["ar", "en"]).default("en"),
    website: z.string().max(500).optional(),
    source: sourceSchema,
  })
  .strict();
const idSchema = z.object({ draftId: z.uuid() });

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new ApiError(
      422,
      "VALIDATION_ERROR",
      "The request contains invalid fields.",
    );
    error.issues = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    throw error;
  }
  return result.data;
}
function token(request) {
  return request.get("x-inquiry-draft-token") || "";
}

export function createInquiriesRouter(
  inquiriesService,
  identityService,
  { cookieName },
) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(
    identityService,
    cookieName,
  );
  router.get("/inquiry-wizard", async (request, response) => {
    const { locale } = parse(localeSchema, request.query);
    response.json({
      data: { wizard: await inquiriesService.getWizard(locale) },
    });
  });
  router.post("/inquiry-drafts", async (request, response) => {
    const result = await inquiriesService.createDraft(
      parse(createSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: result });
  });
  router.get("/inquiry-drafts/:draftId", async (request, response) => {
    const { draftId } = parse(idSchema, request.params);
    response.set("Cache-Control", "no-store");
    response.json({
      data: { draft: await inquiriesService.getDraft(draftId, token(request)) },
    });
  });
  router.put("/inquiry-drafts/:draftId", async (request, response) => {
    const { draftId } = parse(idSchema, request.params);
    response.json({
      data: {
        draft: await inquiriesService.saveDraft(
          draftId,
          token(request),
          parse(saveSchema, request.body),
        ),
      },
    });
  });
  router.post("/inquiry-drafts/:draftId/submit", async (request, response) => {
    const { draftId } = parse(idSchema, request.params);
    const inquiry = await inquiriesService.submit(
      draftId,
      token(request),
      parse(submitSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: { inquiry } });
  });
  router.post("/quick-callbacks", async (request, response) => {
    const callback = await inquiriesService.submitQuickCallback(
      parse(quickCallbackSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: { callback } });
  });
  router.get("/staff/inquiries", authenticate, async (request, response) => {
    response.set("Cache-Control", "no-store");
    response.json({
      data: { inquiries: await inquiriesService.listStaff(request.auth.user) },
    });
  });
  return router;
}
