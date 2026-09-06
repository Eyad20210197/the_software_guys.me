import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import { createAuthenticationMiddleware, requestContext } from "../identity/identity.middleware.js";

const localeSchema = z.object({ locale: z.enum(["ar", "en"]).default("ar") });
const idSchema = z.object({ contentId: z.uuid() });
const keySchema = z.object({ key: z.string().min(2).max(120) });
const translationSchema = z.object({
  label: z.string().trim().max(160).default(""),
  title: z.string().trim().max(240).default(""),
  accent: z.string().trim().max(240).default(""),
  summary: z.string().trim().max(3000).default(""),
  body: z.string().trim().max(20000).default(""),
  ctaLabel: z.string().trim().max(160).default(""),
  items: z.array(z.string().trim().min(1).max(240)).max(30).default([]),
  seoTitle: z.string().trim().max(70).default(""),
  seoDescription: z.string().trim().max(170).default(""),
}).strict();
const contentSchema = z.object({
  kind: z.enum(["page", "section", "service", "product", "navigation", "setting"]),
  key: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  placement: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  iconKey: z.string().trim().max(40).default(""),
  href: z.string().trim().max(300).default(""),
  translations: z.object({ ar: translationSchema, en: translationSchema }).strict(),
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

export function createContentRouter(service, identityService, { cookieName }) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(identityService, cookieName);
  router.get("/content/home", async (request, response) => {
    const { locale } = parse(localeSchema, request.query);
    response.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    response.json({ data: { content: await service.getHome(locale) } });
  });
  router.get("/content/index", async (request, response) => {
    const { locale } = parse(localeSchema, request.query);
    response.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    response.json({ data: { pages: await service.getIndex(locale) } });
  });
  router.get("/content/pages/:key", async (request, response) => {
    const { key } = parse(keySchema, request.params);
    const { locale } = parse(localeSchema, request.query);
    response.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    response.json({ data: { page: await service.getPage(key, locale) } });
  });
  router.get("/staff/content", authenticate, async (request, response) => {
    response.json({ data: { items: await service.listStaff(request.auth.user) } });
  });
  router.post("/staff/content", authenticate, async (request, response) => {
    const item = await service.create(request.auth.user, parse(contentSchema, request.body), requestContext(request));
    response.status(201).json({ data: { item } });
  });
  router.put("/staff/content/:contentId", authenticate, async (request, response) => {
    const { contentId } = parse(idSchema, request.params);
    response.json({ data: { item: await service.update(request.auth.user, contentId, parse(contentSchema, request.body), requestContext(request)) } });
  });
  for (const action of ["publish", "unpublish", "archive", "restore"]) {
    router.post(`/staff/content/:contentId/${action}`, authenticate, async (request, response) => {
      const { contentId } = parse(idSchema, request.params);
      const item = action === "publish"
        ? await service.publish(request.auth.user, contentId, requestContext(request))
        : await service.changeLifecycle(request.auth.user, contentId, action, requestContext(request));
      response.json({ data: { item } });
    });
  }
  return router;
}
