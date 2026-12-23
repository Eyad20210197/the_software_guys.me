import express from "express";
import helmet from "helmet";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { ApiError } from "./features/identity/identity.errors.js";

export function createApp({
  webOrigin,
  checkDatabase,
  identityRouter,
  projectsRouter,
  brandsRouter,
  inquiriesRouter,
  salesRouter,
  contentRouter,
  reportingRouter,
  notificationsRouter,
  uploadsDirectory,
  serveLocalUploads = true,
  trustProxyHops = 0,
  requestLogging = false,
  logger = console,
}) {
  const app = express();
  app.disable("x-powered-by");
  if (trustProxyHops) app.set("trust proxy", trustProxyHops);
  app.use((request, response, next) => {
    const requestId = request.get("x-request-id")?.slice(0, 100) || randomUUID();
    response.set("X-Request-ID", requestId);
    response.locals.requestId = requestId;
    if (requestLogging) {
      const startedAt = performance.now();
      response.on("finish", () => logger.info(JSON.stringify({
        type: "http_request",
        requestId,
        method: request.method,
        path: request.path,
        status: response.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
      })));
    }
    next();
  });
  app.use(helmet());
  app.use(cors({ origin: webOrigin, credentials: true }));
  app.use("/api/v1/staff/sales/leads/bulk", express.json({ limit: "1mb" }));
  app.use(express.json({ limit: "100kb" }));
  app.use((request, response, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return next();
    const origin = request.get("origin");
    if (origin && origin !== webOrigin) {
      return next(
        new ApiError(
          403,
          "INVALID_ORIGIN",
          "The request origin is not allowed.",
        ),
      );
    }
    return next();
  });
  app.get("/api/v1/health", (request, response) =>
    response.json({ status: "ok" }),
  );
  app.get("/api/v1/ready", async (request, response) => {
    response.set("Cache-Control", "no-store");
    try {
      await checkDatabase();
      response.json({ status: "ready" });
    } catch {
      response.status(503).json({ status: "unavailable" });
    }
  });
  if (uploadsDirectory && serveLocalUploads) {
    app.use(
      "/media/projects",
      (request, response, next) => {
        response.set("Cross-Origin-Resource-Policy", "cross-origin");
        next();
      },
      express.static(uploadsDirectory, { maxAge: "1d", immutable: false }),
    );
  }
  if (identityRouter) app.use("/api/v1", identityRouter);
  if (projectsRouter) app.use("/api/v1", projectsRouter);
  if (brandsRouter) app.use("/api/v1", brandsRouter);
  if (inquiriesRouter) app.use("/api/v1", inquiriesRouter);
  if (salesRouter) app.use("/api/v1", salesRouter);
  if (contentRouter) app.use("/api/v1", contentRouter);
  if (reportingRouter) app.use("/api/v1", reportingRouter);
  if (notificationsRouter) app.use("/api/v1", notificationsRouter);
  app.use((request, response) =>
    response
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Endpoint not found." } }),
  );
  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    const status =
      error instanceof ApiError
        ? error.status
        : error.type === "entity.parse.failed"
          ? 400
          : error.type === "entity.too.large"
            ? 413
            : 500;
    if (status === 500) logger.error("Request failed", { name: error.name, requestId: response.locals.requestId });
    response.status(status).json({
      error: {
        code:
          error instanceof ApiError
            ? error.code
            : status === 500
              ? "INTERNAL_ERROR"
              : "INVALID_REQUEST",
        message:
          error instanceof ApiError
            ? error.message
            : status === 500
              ? "Something went wrong."
              : "Invalid request body.",
        ...(error.issues ? { issues: error.issues } : {}),
      },
    });
  });
  return app;
}
