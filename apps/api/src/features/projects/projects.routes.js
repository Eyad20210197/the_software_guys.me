import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import {
  createAuthenticationMiddleware,
  requestContext,
} from "../identity/identity.middleware.js";

const translationSchema = z
  .object({
    title: z.string().trim().max(160).default(""),
    summary: z.string().trim().max(3000).default(""),
    challenge: z.string().trim().max(10000).default(""),
    solution: z.string().trim().max(10000).default(""),
    outcome: z.string().trim().max(10000).default(""),
    seoTitle: z.string().trim().max(70).default(""),
    seoDescription: z.string().trim().max(170).default(""),
  })
  .strict();
const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .default("")
  .refine(
    (value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value),
    "Must be a valid http:// or https:// URL.",
  );

const projectSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    developmentStatus: z.enum([
      "planning",
      "in-development",
      "completed",
      "on-hold",
    ]),
    isFeatured: z.boolean().default(false),
    clientName: z.string().trim().max(160).default(""),
    clientIndustry: z.string().trim().max(120).default(""),
    liveUrl: optionalHttpUrlSchema,
    presentationUrl: optionalHttpUrlSchema,
    services: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    technologies: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
    translations: z
      .object({ ar: translationSchema, en: translationSchema })
      .strict(),
  })
  .strict();
const idSchema = z.object({ projectId: z.uuid() });
const mediaIdSchema = z.object({ projectId: z.uuid(), mediaId: z.uuid() });
const slugSchema = z.object({ slug: z.string().min(2).max(120) });
const localeSchema = z.object({ locale: z.enum(["ar", "en"]).default("en") });
const mediaSchema = z
  .object({
    altAr: z.string().trim().min(1).max(240),
    altEn: z.string().trim().min(1).max(240),
    captionAr: z.string().trim().max(500).default(""),
    captionEn: z.string().trim().max(500).default(""),
    attribution: z.string().trim().max(300).default(""),
  })
  .strict();
const mediaOrderSchema = z
  .object({ mediaIds: z.array(z.uuid()).max(100) })
  .strict();
const MAX_MEDIA_BYTES = 3 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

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

export function createProjectsRouter(
  projectsService,
  identityService,
  { cookieName },
) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(
    identityService,
    cookieName,
  );
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_MEDIA_BYTES, files: 1, fields: 5, parts: 7 },
  });
  const videoUploader = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VIDEO_BYTES, files: 1, fields: 2, parts: 4 },
  });
  const uploadOne = (request, response, next) =>
    uploader.single("file")(request, response, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE")
        return next(
          new ApiError(
            413,
            "MEDIA_TOO_LARGE",
            "The image must be 3 MiB or smaller.",
          ),
        );
      return next(
        new ApiError(422, "INVALID_MEDIA", "The image upload is invalid."),
      );
    });
  const uploadHeroVideo = (request, response, next) =>
    videoUploader.single("file")(request, response, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE")
        return next(
          new ApiError(
            413,
            "VIDEO_TOO_LARGE",
            "The hero video must be 25 MiB or smaller.",
          ),
        );
      return next(
        new ApiError(422, "INVALID_VIDEO", "The video upload is invalid."),
      );
    });

  router.get("/projects", async (request, response) => {
    const { locale } = parse(localeSchema, request.query);
    response.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    response.json({
      data: { projects: await projectsService.listPublic(locale) },
    });
  });
  router.get("/projects/:slug", async (request, response) => {
    const { slug } = parse(slugSchema, request.params);
    const { locale } = parse(localeSchema, request.query);
    response.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    response.json({
      data: { project: await projectsService.getPublic(slug, locale) },
    });
  });
  router.get("/staff/projects", authenticate, async (request, response) => {
    response.json({
      data: { projects: await projectsService.listStaff(request.auth.user) },
    });
  });
  router.post("/staff/projects", authenticate, async (request, response) => {
    const project = await projectsService.create(
      request.auth.user,
      parse(projectSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: { project } });
  });
  router.get(
    "/staff/projects/:projectId",
    authenticate,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      response.json({
        data: {
          project: await projectsService.getStaff(request.auth.user, projectId),
        },
      });
    },
  );
  router.put(
    "/staff/projects/:projectId",
    authenticate,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      const project = await projectsService.update(
        request.auth.user,
        projectId,
        parse(projectSchema, request.body),
        requestContext(request),
      );
      response.json({ data: { project } });
    },
  );
  for (const action of ["publish", "unpublish", "archive", "restore"]) {
    router.post(
      `/staff/projects/:projectId/${action}`,
      authenticate,
      async (request, response) => {
        const { projectId } = parse(idSchema, request.params);
        const project =
          action === "publish"
            ? await projectsService.publish(
                request.auth.user,
                projectId,
                requestContext(request),
              )
            : await projectsService.changeLifecycle(
                request.auth.user,
                projectId,
                action,
                requestContext(request),
              );
        response.json({ data: { project } });
      },
    );
  }
  router.post(
    "/staff/projects/:projectId/media",
    authenticate,
    uploadOne,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      const media = await projectsService.addMedia(
        request.auth.user,
        projectId,
        parse(mediaSchema, request.body),
        request.file,
        requestContext(request),
      );
      response.status(201).json({ data: { media } });
    },
  );
  router.post(
    "/staff/projects/:projectId/media/:mediaId/archive",
    authenticate,
    async (request, response) => {
      const { projectId, mediaId } = parse(mediaIdSchema, request.params);
      await projectsService.archiveMedia(
        request.auth.user,
        projectId,
        mediaId,
        requestContext(request),
      );
      response.status(204).end();
    },
  );
  router.put(
    "/staff/projects/:projectId/media-order",
    authenticate,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      const { mediaIds } = parse(mediaOrderSchema, request.body);
      const project = await projectsService.reorderMedia(
        request.auth.user,
        projectId,
        mediaIds,
        requestContext(request),
      );
      response.json({ data: { project } });
    },
  );
  router.post(
    "/staff/projects/:projectId/hero-video",
    authenticate,
    uploadHeroVideo,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      const project = await projectsService.setHeroVideo(
        request.auth.user,
        projectId,
        request.file,
        requestContext(request),
      );
      response.status(201).json({ data: { project } });
    },
  );
  router.delete(
    "/staff/projects/:projectId/hero-video",
    authenticate,
    async (request, response) => {
      const { projectId } = parse(idSchema, request.params);
      const project = await projectsService.removeHeroVideo(
        request.auth.user,
        projectId,
        requestContext(request),
      );
      response.json({ data: { project } });
    },
  );
  return router;
}
