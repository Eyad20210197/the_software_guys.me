import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { sendNotification } from "web-push";
import { ApiError } from "../identity/identity.errors.js";

export const PUSH_NOTIFICATION_ROLES = Object.freeze([
  "platform-admin",
  "sales-manager",
  "sales-employee",
]);
const PUSH_ROLE_SET = new Set(PUSH_NOTIFICATION_ROLES);
const INQUIRY_INTAKE_ROLES = ["platform-admin", "sales-manager"];
const LOCALES = new Set(["ar", "en"]);
const BASE64URL = /^[A-Za-z0-9_-]+$/;
const EXPIRED_STATUS_CODES = new Set([404, 410]);

const PROJECT_TYPE_LABELS = {
  website: { en: "website", ar: "موقع إلكتروني" },
  "web-app": { en: "web app", ar: "تطبيق ويب" },
  "mobile-app": { en: "mobile app", ar: "تطبيق موبايل" },
  ecommerce: { en: "e-commerce", ar: "متجر إلكتروني" },
  automation: { en: "automation", ar: "أتمتة أعمال" },
  other: { en: "custom software", ar: "برمجة مخصصة" },
};

const FOLLOW_UP_KIND_LABELS = {
  email: { en: "email", ar: "بريد إلكتروني" },
  call: { en: "call", ar: "مكالمة" },
  whatsapp: { en: "WhatsApp", ar: "واتساب" },
  meeting: { en: "meeting", ar: "اجتماع" },
  other: { en: "scheduled", ar: "مجدولة" },
};

function assertPushRole(actor) {
  if (!actor || !PUSH_ROLE_SET.has(actor.role)) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "You do not have permission to manage sales push notifications.",
    );
  }
}

export function isSafePushEndpoint(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length < 12 || endpoint.length > 2048) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || !host.includes(".")) return false;
  if (isIP(host) !== 0) return false;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  return true;
}

function normalizeLocale(locale) {
  return LOCALES.has(locale) ? locale : "en";
}

function projectTypeLabel(projectType, locale) {
  if (!projectType) {
    return locale === "ar" ? "عميل محتمل" : "lead";
  }
  const labels = PROJECT_TYPE_LABELS[projectType] || PROJECT_TYPE_LABELS.other;
  return labels[locale] || labels.en;
}

function followUpKindLabel(kind, locale) {
  const labels = FOLLOW_UP_KIND_LABELS[kind] || FOLLOW_UP_KIND_LABELS.other;
  return labels[locale] || labels.en;
}

function cleanUserAgent(value) {
  return typeof value === "string" ? value.trim().slice(0, 500) || null : null;
}

function defaultSendPush(subscription, payload, options) {
  return sendNotification(subscription, payload, options);
}

export function createNotificationsService(
  repository,
  {
    vapidPublicKey = "",
    vapidPrivateKey = "",
    vapidSubject = "",
    sendPush = defaultSendPush,
    now = () => new Date(),
    logger = console,
  } = {},
) {
  const enabled = Boolean(vapidPublicKey && vapidPrivateKey && vapidSubject);
  const vapidDetails = enabled
    ? {
        subject: vapidSubject,
        publicKey: vapidPublicKey,
        privateKey: vapidPrivateKey,
      }
    : null;

  async function deliver(subscriptions, buildPayload) {
    if (!enabled || !subscriptions.length) {
      return { attempted: 0, delivered: 0, removed: 0 };
    }
    const expiredIds = [];
    let delivered = 0;

    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        const locale = normalizeLocale(sub.locale);
        const payload = buildPayload(locale);
        const webPushSubscription = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        };
        await sendPush(webPushSubscription, JSON.stringify(payload), {
          vapidDetails,
          TTL: 86400,
          timeout: 10_000,
          urgency: "high",
        });
        return sub.id;
      }),
    );

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        delivered += 1;
        return;
      }
      const statusCode = result.reason?.statusCode;
      if (EXPIRED_STATUS_CODES.has(statusCode)) {
        expiredIds.push(subscriptions[index].id);
        return;
      }
      logger.error(
        JSON.stringify({
          type: "push_delivery_failed",
          statusCode: statusCode || null,
          name: result.reason?.name || "Error",
        }),
      );
    });

    if (expiredIds.length) {
      try {
        await repository.deleteByIds(expiredIds);
      } catch (error) {
        logger.error(
          JSON.stringify({
            type: "push_cleanup_failed",
            count: expiredIds.length,
            name: error?.name || "Error",
          }),
        );
      }
    }

    return {
      attempted: subscriptions.length,
      delivered,
      removed: expiredIds.length,
    };
  }

  return {
    isEnabled() {
      return enabled;
    },

    async getClientConfig(actor) {
      assertPushRole(actor);
      const subscriptionCount = await repository.countForUser(actor.id);
      return {
        enabled,
        publicKey: enabled ? vapidPublicKey : null,
        subscriptionCount,
      };
    },

    async subscribe(actor, input, context = {}) {
      assertPushRole(actor);
      if (!enabled) {
        throw new ApiError(
          503,
          "PUSH_NOT_CONFIGURED",
          "Push notifications are not configured on the server.",
        );
      }
      if (!isSafePushEndpoint(input.endpoint)) {
        throw new ApiError(
          422,
          "INVALID_PUSH_ENDPOINT",
          "The push subscription endpoint is invalid.",
        );
      }
      const p256dh = input.keys?.p256dh?.trim();
      const auth = input.keys?.auth?.trim();
      if (
        !p256dh ||
        !auth ||
        p256dh.length < 40 ||
        p256dh.length > 256 ||
        auth.length < 16 ||
        auth.length > 128 ||
        !BASE64URL.test(p256dh) ||
        !BASE64URL.test(auth)
      ) {
        throw new ApiError(
          422,
          "INVALID_PUSH_KEYS",
          "The push subscription encryption keys are invalid.",
        );
      }
      const locale = normalizeLocale(input.locale);
      await repository.upsertSubscription({
        id: randomUUID(),
        userId: actor.id,
        endpoint: input.endpoint,
        p256dh,
        auth,
        locale,
        userAgent: cleanUserAgent(context.userAgent),
        lastSeenAt: now(),
      });
      return { subscribed: true, locale };
    },

    async unsubscribe(actor, endpoint) {
      assertPushRole(actor);
      if (typeof endpoint !== "string" || !endpoint.trim()) {
        throw new ApiError(
          422,
          "INVALID_PUSH_ENDPOINT",
          "A push subscription endpoint is required.",
        );
      }
      await repository.deleteByUserAndEndpoint(actor.id, endpoint.trim());
    },

    async sendTestNotification(actor) {
      assertPushRole(actor);
      if (!enabled) {
        throw new ApiError(
          503,
          "PUSH_NOT_CONFIGURED",
          "Push notifications are not configured on the server.",
        );
      }
      const subscriptions = await repository.findActiveByUserId(
        actor.id,
        PUSH_NOTIFICATION_ROLES,
      );
      return deliver(subscriptions, (locale) => ({
        title:
          locale === "ar"
            ? "إشعارات The Software Guys مفعّلة"
            : "The Software Guys alerts are active",
        body:
          locale === "ar"
            ? "ستصلك تنبيهات الطلبات الجديدة والتعيينات ومواعيد المتابعة هنا."
            : "You will receive new inquiry, assignment, and follow-up alerts here.",
        url: `/${locale}/staff#sales`,
        tag: `test-${actor.id}`,
        locale,
        dir: locale === "ar" ? "rtl" : "ltr",
      }));
    },

    async notifyNewInquiry(inquiry) {
      if (!enabled || !inquiry || inquiry.reviewStatus === "spam-review") {
        return { attempted: 0, delivered: 0, removed: 0 };
      }
      const subscriptions = await repository.findActiveByRoles(
        INQUIRY_INTAKE_ROLES,
      );
      const isDuplicate = inquiry.reviewStatus === "suspected-duplicate";
      const isQuickCallback = Boolean(inquiry.isQuickCallback);
      return deliver(subscriptions, (locale) => {
        if (isQuickCallback) {
          return {
            title:
              locale === "ar"
                ? isDuplicate
                  ? "طلب مكالمة مكرر"
                  : "طلب مكالمة سريعة"
                : isDuplicate
                  ? "Duplicate callback request"
                  : "Quick callback request",
            body:
              locale === "ar"
                ? "طلب زائر مكالمة سريعة من الموقع. افتح قسم العملاء للتواصل والتعيين."
                : "A visitor requested a quick callback. Open Customers to call back and assign.",
            url: `/${locale}/staff#customers`,
            tag: `inquiry-${inquiry.id}`,
            locale,
            dir: locale === "ar" ? "rtl" : "ltr",
          };
        }
        const typeLabel = projectTypeLabel(inquiry.projectType, locale);
        return {
          title:
            locale === "ar"
              ? isDuplicate
                ? "طلب مشروع مكرر للمراجعة"
                : "طلب مشروع جديد"
              : isDuplicate
                ? "Duplicate project inquiry"
                : "New project inquiry",
          body:
            locale === "ar"
              ? `وصل طلب جديد (${typeLabel}). افتح قسم العملاء للمراجعة والتعيين.`
              : `A new ${typeLabel} inquiry arrived. Open Customers to review and assign.`,
          url: `/${locale}/staff#customers`,
          tag: `inquiry-${inquiry.id}`,
          locale,
          dir: locale === "ar" ? "rtl" : "ltr",
        };
      });
    },

    async notifyInquiryAssigned({ inquiry, assigneeId, assignedBy }) {
      if (
        !enabled ||
        !inquiry ||
        !assigneeId ||
        assigneeId === assignedBy?.id
      ) {
        return { attempted: 0, delivered: 0, removed: 0 };
      }
      const subscriptions = await repository.findActiveByUserId(
        assigneeId,
        PUSH_NOTIFICATION_ROLES,
      );
      const assignerName =
        assignedBy?.displayName?.trim() || "Sales Manager";
      return deliver(subscriptions, (locale) => {
        const typeLabel = projectTypeLabel(inquiry.projectType, locale);
        return {
          title:
            locale === "ar"
              ? "تم تعيين عميل لك"
              : "Customer assigned to you",
          body:
            locale === "ar"
              ? `قام ${assignerName} بتعيين (${typeLabel}) لك. افتح قسم العملاء للمتابعة.`
              : `${assignerName} assigned a ${typeLabel} to you. Open Customers to follow up.`,
          url: `/${locale}/staff#customers`,
          tag: `assignment-${inquiry.id}`,
          locale,
          dir: locale === "ar" ? "rtl" : "ltr",
        };
      });
    },

    async notifyLeadsAssignedBulk({ count, assigneeId, assignedBy }) {
      if (
        !enabled ||
        !count ||
        count < 1 ||
        !assigneeId ||
        assigneeId === assignedBy?.id
      ) {
        return { attempted: 0, delivered: 0, removed: 0 };
      }
      const subscriptions = await repository.findActiveByUserId(
        assigneeId,
        PUSH_NOTIFICATION_ROLES,
      );
      const assignerName =
        assignedBy?.displayName?.trim() || "Sales Manager";
      return deliver(subscriptions, (locale) => ({
        title:
          locale === "ar"
            ? "تم تعيين عملاء جدد لك"
            : "New customers assigned to you",
        body:
          locale === "ar"
            ? `قام ${assignerName} بتعيين ${count} من العملاء لك. افتح قسم العملاء للمتابعة.`
            : `${assignerName} assigned ${count} ${count === 1 ? "customer" : "customers"} to you. Open Customers to follow up.`,
        url: `/${locale}/staff#customers`,
        tag: `bulk-assignment-${assigneeId}-${Date.now()}`,
        locale,
        dir: locale === "ar" ? "rtl" : "ltr",
      }));
    },

    async notifyFollowUpReminder(followUp) {
      if (!enabled || !followUp?.ownerId) {
        return { attempted: 0, delivered: 0, removed: 0 };
      }
      const subscriptions = await repository.findActiveByUserId(
        followUp.ownerId,
        PUSH_NOTIFICATION_ROLES,
      );
      const isDueNow = new Date(followUp.dueAt) <= now();
      return deliver(subscriptions, (locale) => {
        const kindLabel = followUpKindLabel(followUp.kind, locale);
        return {
          title:
            locale === "ar"
              ? "تذكير بموعد متابعة"
              : "Follow-up reminder",
          body:
            locale === "ar"
              ? isDueNow
                ? `لديك متابعة (${kindLabel}) مستحقة الآن. افتح مساحة المبيعات للمتابعة.`
                : `لديك متابعة (${kindLabel}) قريبة الموعد. افتح مساحة المبيعات للاستعداد.`
              : isDueNow
                ? `You have a ${kindLabel} follow-up due now. Open Sales to follow up.`
                : `You have a ${kindLabel} follow-up coming up soon. Open Sales for details.`,
          url: `/${locale}/staff#sales`,
          tag: `follow-up-${followUp.id}`,
          locale,
          dir: locale === "ar" ? "rtl" : "ltr",
        };
      });
    },
  };
}
