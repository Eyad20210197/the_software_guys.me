import express from "express";
import helmet from "helmet";
import cors from "cors";
import { ApiError } from "./features/identity/identity.errors.js";

export function createApp({
  webOrigin,
  checkDatabase,
  identityRouter,
  projectsRouter,
  inquiriesRouter,
  salesRouter,
  contentRouter,
  reportingRouter,
  uploadsDirectory,
  logger = console,
}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: webOrigin, credentials: true }));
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
  if (uploadsDirectory) {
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
  if (inquiriesRouter) app.use("/api/v1", inquiriesRouter);
  if (salesRouter) app.use("/api/v1", salesRouter);
  if (contentRouter) app.use("/api/v1", contentRouter);
  if (reportingRouter) app.use("/api/v1", reportingRouter);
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
    if (status === 500) logger.error("Request failed", { name: error.name });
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
