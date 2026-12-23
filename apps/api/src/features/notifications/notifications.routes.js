import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../identity/identity.errors.js";
import {
  createAuthenticationMiddleware,
  requestContext,
} from "../identity/identity.middleware.js";

const subscribeSchema = z
  .object({
    endpoint: z.string().trim().min(12).max(2048),
    keys: z
      .object({
        p256dh: z.string().trim().min(40).max(256),
        auth: z.string().trim().min(16).max(128),
      })
      .strict(),
    locale: z.enum(["ar", "en"]).default("en"),
  })
  .strict();

const unsubscribeSchema = z
  .object({
    endpoint: z.string().trim().min(1).max(2048),
  })
  .strict();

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

export function createNotificationsRouter(
  notificationsService,
  identityService,
  { cookieName },
) {
  const router = Router();
  const authenticate = createAuthenticationMiddleware(
    identityService,
    cookieName,
  );

  router.get("/notifications/config", authenticate, async (request, response) => {
    response.set("Cache-Control", "no-store");
    response.json({
      data: await notificationsService.getClientConfig(request.auth.user),
    });
  });

  router.post(
    "/notifications/subscriptions",
    authenticate,
    async (request, response) => {
      const input = parse(subscribeSchema, request.body);
      const data = await notificationsService.subscribe(
        request.auth.user,
        input,
        requestContext(request),
      );
      response.status(201).json({ data });
    },
  );

  router.delete(
    "/notifications/subscriptions",
    authenticate,
    async (request, response) => {
      const input = parse(unsubscribeSchema, request.body);
      await notificationsService.unsubscribe(request.auth.user, input.endpoint);
      response.status(204).end();
    },
  );

  router.post("/notifications/test", authenticate, async (request, response) => {
    const data = await notificationsService.sendTestNotification(
      request.auth.user,
    );
    response.json({ data });
  });

  return router;
}
