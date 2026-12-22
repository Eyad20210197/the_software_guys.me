import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import {
  createAuthenticationMiddleware,
  requestContext,
} from "../identity/identity.middleware.js";

const optionalHrefSchema = z
  .string()
  .trim()
  .max(500)
  .default("")
  .refine(
    (value) =>
      value === "" ||
      /^https?:\/\/[^\s]+$/i.test(value) ||
      /^\/[^\s]*$/.test(value),
    "Must be a valid http(s):// URL or internal /path.",
  );

const brandSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    industry: z.string().trim().max(120).default(""),
    href: optionalHrefSchema,
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).optional(),
  })
  .strict();

const idSchema = z.object({ brandId: z.uuid() });
const orderSchema = z
  .object({ brandIds: z.array(z.uuid()).max(200) })
  .strict();

const MAX_LOGO_BYTES = 3 * 1024 * 1024;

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

export function createBrandsRouter(
  brandsService,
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
    limits: { fileSize: MAX_LOGO_BYTES, files: 1, fields: 2, parts: 4 },
  });
  const uploadLogo = (request, response, next) =>
    uploader.single("file")(request, response, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(
          new ApiError(
            413,
            "MEDIA_TOO_LARGE",
            "The brand logo must be 3 MiB or smaller.",
          ),
        );
      }
      return next(
        new ApiError(422, "INVALID_MEDIA", "The brand logo upload is invalid."),
      );
    });

  router.get("/brands", async (_request, response) => {
    response.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    response.json({ data: { brands: await brandsService.listPublic() } });
  });

  router.get("/staff/brands", authenticate, async (request, response) => {
    response.json({
      data: { brands: await brandsService.listStaff(request.auth.user) },
    });
  });

  router.post("/staff/brands", authenticate, async (request, response) => {
    const brand = await brandsService.create(
      request.auth.user,
      parse(brandSchema, request.body),
      requestContext(request),
    );
    response.status(201).json({ data: { brand } });
  });

  router.put("/staff/brands/:brandId", authenticate, async (request, response) => {
    const { brandId } = parse(idSchema, request.params);
    const brand = await brandsService.update(
      request.auth.user,
      brandId,
      parse(brandSchema, request.body),
      requestContext(request),
    );
    response.json({ data: { brand } });
  });

  router.post(
    "/staff/brands/:brandId/logo",
    authenticate,
    uploadLogo,
    async (request, response) => {
      const { brandId } = parse(idSchema, request.params);
      const brand = await brandsService.setLogo(
        request.auth.user,
        brandId,
        request.file,
        requestContext(request),
      );
      response.status(201).json({ data: { brand } });
    },
  );

  router.delete(
    "/staff/brands/:brandId/logo",
    authenticate,
    async (request, response) => {
      const { brandId } = parse(idSchema, request.params);
      const brand = await brandsService.removeLogo(
        request.auth.user,
        brandId,
        requestContext(request),
      );
      response.json({ data: { brand } });
    },
  );

  router.put("/staff/brands-order", authenticate, async (request, response) => {
    const { brandIds } = parse(orderSchema, request.body);
    const brands = await brandsService.reorder(
      request.auth.user,
      brandIds,
      requestContext(request),
    );
    response.json({ data: { brands } });
  });

  router.delete("/staff/brands/:brandId", authenticate, async (request, response) => {
    const { brandId } = parse(idSchema, request.params);
    await brandsService.remove(
      request.auth.user,
      brandId,
      requestContext(request),
    );
    response.status(204).end();
  });

  return router;
}
