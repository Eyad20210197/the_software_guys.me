import { readEnv } from "./config/env.js";
import { createDatabase } from "./infrastructure/database/connection.js";
import { createApp } from "./app.js";
import { initializeIdentityModels } from "./features/identity/identity.models.js";
import { createIdentityRepository } from "./features/identity/identity.repository.js";
import { createIdentityService } from "./features/identity/identity.service.js";
import { createIdentityRouter } from "./features/identity/identity.routes.js";
import path from "node:path";
import { initializeProjectModels } from "./features/projects/projects.models.js";
import { createProjectsRepository } from "./features/projects/projects.repository.js";
import { createProjectsService } from "./features/projects/projects.service.js";
import { createProjectsRouter } from "./features/projects/projects.routes.js";
import { createLocalProjectStorage } from "./features/projects/local-project-storage.js";
import { createImageKitProjectStorage } from "./features/projects/imagekit-project-storage.js";
import { initializeBrandModels } from "./features/brands/brands.models.js";
import { createBrandsRepository } from "./features/brands/brands.repository.js";
import { createBrandsService } from "./features/brands/brands.service.js";
import { createBrandsRouter } from "./features/brands/brands.routes.js";
import { initializeInquiryModels } from "./features/inquiries/inquiries.models.js";
import { createInquiriesRepository } from "./features/inquiries/inquiries.repository.js";
import { createInquiriesService } from "./features/inquiries/inquiries.service.js";
import { createInquiriesRouter } from "./features/inquiries/inquiries.routes.js";
import { initializeSalesModels } from "./features/sales/sales.models.js";
import { createSalesRepository } from "./features/sales/sales.repository.js";
import { createSalesService } from "./features/sales/sales.service.js";
import { createSalesRouter } from "./features/sales/sales.routes.js";
import { initializeContentModels } from "./features/content/content.models.js";
import { createContentRepository } from "./features/content/content.repository.js";
import { createContentService } from "./features/content/content.service.js";
import { createContentRouter } from "./features/content/content.routes.js";
import { initializeReportingModels } from "./features/reporting/reporting.models.js";
import { createReportingRepository } from "./features/reporting/reporting.repository.js";
import { createReportingService } from "./features/reporting/reporting.service.js";
import { createReportingRouter } from "./features/reporting/reporting.routes.js";
import { initializeNotificationModels } from "./features/notifications/notifications.models.js";
import { createNotificationsRepository } from "./features/notifications/notifications.repository.js";
import { createNotificationsService } from "./features/notifications/notifications.service.js";
import { createNotificationsRouter } from "./features/notifications/notifications.routes.js";
import { startFollowUpReminderScheduler } from "./features/notifications/follow-up-reminder-scheduler.js";
const config = readEnv();
const database = createDatabase(config);
try {
  await database.authenticate();
} catch {
  console.error(
    "Database connection failed. Check availability and configuration.",
  );
  await database.close();
  process.exit(1);
}
const models = initializeIdentityModels(database);
const identityRepository = createIdentityRepository(database, models);
const identityService = createIdentityService(identityRepository, {
  sessionTtlHours: config.SESSION_TTL_HOURS,
  invitationTtlHours: config.INVITATION_TTL_HOURS,
});
const identityRouter = createIdentityRouter(identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
  isProduction: config.NODE_ENV === "production",
});
const uploadsDirectory = path.resolve(config.UPLOADS_DIRECTORY, "projects");
const projectModels = initializeProjectModels(database, models);
const projectsRepository = createProjectsRepository(database, projectModels);
const projectStorage = config.STORAGE_PROVIDER === "imagekit"
  ? createImageKitProjectStorage({
      publicKey: config.IMAGEKIT_PUBLIC_KEY,
      privateKey: config.IMAGEKIT_PRIVATE_KEY || config.IMAGEKIT_SECRET_KEY,
      urlEndpoint: config.IMAGEKIT_URL_ENDPOINT,
      folder: config.IMAGEKIT_FOLDER,
    })
  : createLocalProjectStorage({ rootDirectory: uploadsDirectory, publicApiUrl: config.PUBLIC_API_URL });
const projectsService = createProjectsService(
  projectsRepository,
  identityService,
  projectStorage,
);
const projectsRouter = createProjectsRouter(projectsService, identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
});
const brandModels = initializeBrandModels(database, models);
const brandsRepository = createBrandsRepository(database, brandModels);
const brandsService = createBrandsService(
  brandsRepository,
  identityService,
  projectStorage,
);
const brandsRouter = createBrandsRouter(brandsService, identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
});
const notificationModels = initializeNotificationModels(database, models);
const notificationsRepository = createNotificationsRepository(database, {
  ...models,
  ...notificationModels,
});
const notificationsService = createNotificationsService(
  notificationsRepository,
  {
    vapidPublicKey: config.VAPID_PUBLIC_KEY,
    vapidPrivateKey: config.VAPID_PRIVATE_KEY,
    vapidSubject: config.VAPID_SUBJECT,
  },
);
const notificationsRouter = createNotificationsRouter(
  notificationsService,
  identityService,
  { cookieName: config.SESSION_COOKIE_NAME },
);
const inquiryModels = initializeInquiryModels(database, projectModels);
const inquiriesRepository = createInquiriesRepository(database, inquiryModels);
const inquiriesService = createInquiriesService(
  inquiriesRepository,
  projectsService,
  identityService,
  {
    hashSecret: config.INQUIRY_HASH_SECRET,
    draftTtlDays: config.INQUIRY_DRAFT_TTL_DAYS,
    notificationsService,
  },
);
const inquiriesRouter = createInquiriesRouter(
  inquiriesService,
  identityService,
  { cookieName: config.SESSION_COOKIE_NAME },
);
const salesModels = initializeSalesModels(database, {
  ...models,
  ...inquiryModels,
});
const salesRepository = createSalesRepository(database, {
  ...models,
  ...inquiryModels,
  ...salesModels,
});
const salesService = createSalesService(salesRepository, identityService, {
  notificationsService,
});
const salesRouter = createSalesRouter(salesService, identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
});
const contentModels = initializeContentModels(database, models);
const contentRepository = createContentRepository(database, contentModels);
const contentService = createContentService(contentRepository, identityService);
const contentRouter = createContentRouter(contentService, identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
});
const reportingModels = initializeReportingModels(database);
const reportingRepository = createReportingRepository(database, reportingModels);
const reportingService = createReportingService(reportingRepository, {
  secret: config.INQUIRY_HASH_SECRET,
});
const reportingRouter = createReportingRouter(reportingService, identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
});
const app = createApp({
  webOrigin: config.WEB_ORIGIN,
  checkDatabase: () => database.authenticate(),
  identityRouter,
  projectsRouter,
  brandsRouter,
  inquiriesRouter,
  salesRouter,
  contentRouter,
  reportingRouter,
  notificationsRouter,
  uploadsDirectory,
  serveLocalUploads: config.STORAGE_PROVIDER === "local",
  trustProxyHops: config.TRUST_PROXY_HOPS,
  requestLogging: config.NODE_ENV === "production",
});
const reminderScheduler = notificationsService.isEnabled()
  ? startFollowUpReminderScheduler({
      salesService,
      intervalSeconds: config.FOLLOW_UP_REMINDER_INTERVAL_SECONDS,
      leadMinutes: config.FOLLOW_UP_REMINDER_LEAD_MINUTES,
    })
  : { stop() {} };
const server = app.listen(config.PORT, "0.0.0.0", () =>
  console.info("API listening on port " + config.PORT),
);
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  reminderScheduler.stop();
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  server.close(async () => {
    await database.close();
    clearTimeout(timeout);
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
