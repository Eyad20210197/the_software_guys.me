import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";
import { createOpaqueToken, hashToken } from "../identity/tokens.js";
import { cleanPhone, isValidPhone, normalizePhone } from "./phone.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROJECT_TYPES = new Set([
  "website",
  "web-app",
  "mobile-app",
  "ecommerce",
  "automation",
  "other",
]);
const PROJECT_STAGES = new Set(["idea", "existing", "rebuild"]);
const TIMELINES = new Set([
  "asap",
  "one-three-months",
  "three-six-months",
  "exploring",
]);
const CONTACT_METHODS = new Set(["email", "phone", "whatsapp"]);
const SALES_INTAKE_ROLES = new Set(["platform-admin", "sales-manager"]);

function clean(value, maximum) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}
function assertAnswerSize(answers) {
  if (
    !answers ||
    typeof answers !== "object" ||
    Array.isArray(answers) ||
    JSON.stringify(answers).length > 50_000
  )
    throw new ApiError(
      422,
      "INVALID_DRAFT",
      "The draft answers are invalid or too large.",
    );
}
function safeSource(source = {}) {
  return {
    sourcePath: clean(source.sourcePath, 500) || null,
    referrer: clean(source.referrer, 1000) || null,
    utmSource: clean(source.utmSource, 200) || null,
    utmMedium: clean(source.utmMedium, 200) || null,
    utmCampaign: clean(source.utmCampaign, 200) || null,
    utmContent: clean(source.utmContent, 200) || null,
    utmTerm: clean(source.utmTerm, 200) || null,
  };
}
function localizeDefinition(definition, locale) {
  return {
    steps: definition.steps.map((step) => ({
      id: step.id,
      fields: step.fields.map((field) => ({
        ...field,
        label: field.label[locale],
        options: field.options?.map((option) => ({
          value: option.value,
          label: option.label[locale],
        })),
      })),
    })),
  };
}
function validateFinal(raw) {
  const answers = { ...raw };
  const issues = [];
  const requireText = (field, maximum) => {
    const value = clean(answers[field], maximum);
    if (!value) issues.push(field);
    answers[field] = value;
  };
  requireText("contactName", 120);
  requireText("summary", 3000);
  answers.phone = cleanPhone(answers.phone, 40);
  if (!isValidPhone(answers.phone)) issues.push("phone");
  answers.email = clean(answers.email, 320).toLowerCase();
  if (answers.email && !EMAIL.test(answers.email)) issues.push("email");
  answers.company = clean(answers.company, 160);
  answers.otherProjectType = clean(answers.otherProjectType, 80);
  delete answers.budgetRange;
  if (!PROJECT_TYPES.has(answers.projectType)) issues.push("projectType");
  if (answers.projectType === "other" && !answers.otherProjectType)
    issues.push("otherProjectType");
  if (!PROJECT_STAGES.has(answers.projectStage)) issues.push("projectStage");
  if (!TIMELINES.has(answers.timeline)) issues.push("timeline");
  if (!CONTACT_METHODS.has(answers.preferredContact))
    issues.push("preferredContact");
  if (answers.preferredContact === "email" && !answers.email)
    issues.push("email");
  if (answers.consent !== true) issues.push("consent");
  answers.marketingConsent = answers.marketingConsent === true;
  answers.consent = answers.consent === true;
  answers.website = clean(answers.website, 500);
  if (issues.length) {
    const error = new ApiError(
      422,
      "INQUIRY_INCOMPLETE",
      "Complete the required inquiry fields.",
    );
    error.issues = [...new Set(issues)].map((path) => ({
      path,
      message: "Required or invalid.",
    }));
    throw error;
  }
  return answers;
}
function draftResponse(draft) {
  return {
    id: draft.id,
    wizardVersion: draft.wizardVersion,
    locale: draft.locale,
    answers: draft.answers,
    expiresAt: draft.expiresAt,
    projectId: draft.projectId,
  };
}
function tokenMatches(token, expectedHash) {
  if (!token) return false;
  const actual = Buffer.from(hashToken(token));
  const expected = Buffer.from(expectedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createInquiriesService(
  repository,
  projectsService,
  identityService,
  {
    hashSecret,
    draftTtlDays = 14,
    now = () => new Date(),
    notificationsService = null,
    logger = console,
  },
) {
  function ipHash(ip = "") {
    return createHmac("sha256", hashSecret).update(ip).digest("hex");
  }
  async function authorizedDraft(id, token, options = {}) {
    const draft = await repository.findDraft(id, options);
    if (!draft || !tokenMatches(token, draft.resumeTokenHash))
      throw new ApiError(
        404,
        "DRAFT_NOT_FOUND",
        "Inquiry draft was not found.",
      );
    if (draft.expiresAt <= now())
      throw new ApiError(
        410,
        "DRAFT_EXPIRED",
        "This inquiry draft has expired.",
      );
    if (draft.submittedAt)
      throw new ApiError(
        409,
        "DRAFT_SUBMITTED",
        "This inquiry has already been submitted.",
      );
    return draft;
  }
  return {
    async getWizard(locale) {
      const definition = await repository.getActiveDefinition();
      if (!definition)
        throw new ApiError(
          503,
          "WIZARD_UNAVAILABLE",
          "The project inquiry form is temporarily unavailable.",
        );
      return {
        version: definition.version,
        locale,
        ...localizeDefinition(definition.definition, locale),
      };
    },
    async createDraft(input, context = {}) {
      const definition = await repository.getActiveDefinition();
      if (!definition)
        throw new ApiError(
          503,
          "WIZARD_UNAVAILABLE",
          "The project inquiry form is temporarily unavailable.",
        );
      const project = input.projectSlug
        ? await projectsService.resolvePublishedReference(input.projectSlug)
        : null;
      if (input.projectSlug && !project)
        throw new ApiError(
          422,
          "INVALID_PROJECT_CONTEXT",
          "The referenced project is unavailable.",
        );
      const token = createOpaqueToken();
      const timestamp = now();
      const draft = await repository.createDraft({
        id: randomUUID(),
        resumeTokenHash: hashToken(token),
        wizardVersion: definition.version,
        locale: input.locale,
        answers: {},
        projectId: project?.id || null,
        ...safeSource(input.source),
        ipHash: ipHash(context.ipAddress),
        userAgent: clean(context.userAgent, 500) || null,
        startedAt: timestamp,
        lastSavedAt: timestamp,
        expiresAt: new Date(timestamp.getTime() + draftTtlDays * 86400000),
        submittedAt: null,
      });
      return { draft: draftResponse(draft), token };
    },
    async getDraft(id, token) {
      return draftResponse(await authorizedDraft(id, token));
    },
    async saveDraft(id, token, input) {
      assertAnswerSize(input.answers);
      const draft = await authorizedDraft(id, token);
      await repository.updateDraft(draft, {
        answers: input.answers,
        lastSavedAt: now(),
        ...safeSource(input.source),
      });
      return draftResponse(draft);
    },
    async submit(id, token, input, context = {}) {
      assertAnswerSize(input.answers);
      const answers = validateFinal(input.answers);
      const created = await repository.transaction(async (transaction) => {
        const draft = await authorizedDraft(id, token, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        const timestamp = now();
        const recentSince = new Date(timestamp.getTime() - 3600000);
        if (
          (await repository.countRecentSubmissions(draft.ipHash, recentSince, {
            transaction,
          })) >= 5
        )
          throw new ApiError(
            429,
            "SUBMISSION_RATE_LIMITED",
            "Too many requests were submitted. Please try again later.",
          );
        const phoneNormalized = normalizePhone(answers.phone);
        const duplicateSince = new Date(timestamp.getTime() - 7 * 86400000);
        const duplicate = repository.findRecentDuplicate
          ? await repository.findRecentDuplicate(
              {
                phoneNormalized,
                email: answers.email || null,
                since: duplicateSince,
              },
              { transaction },
            )
          : answers.email
            ? await repository.findRecentByEmail(
                answers.email,
                duplicateSince,
                { transaction },
              )
            : null;
        const spamSignals = [];
        if (answers.website) spamSignals.push("honeypot");
        if (timestamp.getTime() - draft.startedAt.getTime() < 3000)
          spamSignals.push("completed-too-fast");
        const reviewStatus = spamSignals.length
          ? "spam-review"
          : duplicate
            ? "suspected-duplicate"
            : "new";
        const inquiry = await repository.createInquiry(
          {
            id: randomUUID(),
            draftId: draft.id,
            wizardVersion: draft.wizardVersion,
            locale: draft.locale,
            projectId: draft.projectId,
            customerId: null,
            createdByUserId: null,
            recordType: "lead",
            entrySource: "website",
            contactName: answers.contactName,
            email: answers.email || null,
            phone: answers.phone,
            phoneNormalized,
            company: answers.company || null,
            projectType: answers.projectType,
            summary: answers.summary,
            budgetRange: null,
            timeline: answers.timeline,
            preferredContact: answers.preferredContact,
            consent: true,
            marketingConsent: answers.marketingConsent,
            answers,
            ...safeSource({
              sourcePath: draft.sourcePath,
              referrer: draft.referrer,
              utmSource: draft.utmSource,
              utmMedium: draft.utmMedium,
              utmCampaign: draft.utmCampaign,
              utmContent: draft.utmContent,
              utmTerm: draft.utmTerm,
            }),
            duplicateOfInquiryId: duplicate?.id || null,
            duplicateScore: duplicate ? 1 : 0,
            spamSignals,
            reviewStatus,
            submittedAt: timestamp,
            archivedAt: null,
          },
          { transaction },
        );
        await repository.updateDraft(
          draft,
          { answers, submittedAt: timestamp, lastSavedAt: timestamp },
          { transaction },
        );
        await identityService.recordAudit(
          null,
          {
            action: "inquiry.submitted",
            entityType: "inquiry",
            entityId: inquiry.id,
            metadata: { reviewStatus },
          },
          context,
          { transaction },
        );
        return {
          id: inquiry.id,
          submittedAt: inquiry.submittedAt,
          projectType: inquiry.projectType,
          reviewStatus: inquiry.reviewStatus,
        };
      });
      if (notificationsService && created.reviewStatus !== "spam-review") {
        Promise.resolve()
          .then(() => notificationsService.notifyNewInquiry(created))
          .catch((error) =>
            logger.error("New inquiry push dispatch failed", {
              name: error?.name || "Error",
            }),
          );
      }
      return { id: created.id, submittedAt: created.submittedAt };
    },
    async submitQuickCallback(input, context = {}) {
      const contactName = clean(input.contactName, 120);
      const phone = cleanPhone(input.phone, 40);
      const note = clean(input.note, 500) || null;
      const website = clean(input.website, 500);
      const locale = input.locale === "ar" ? "ar" : "en";
      const source = safeSource(input.source);

      const issues = [];
      if (!contactName) issues.push("contactName");
      if (!isValidPhone(phone)) issues.push("phone");
      if (issues.length) {
        const error = new ApiError(
          422,
          "CALLBACK_INCOMPLETE",
          "Enter your name and a valid phone number.",
        );
        error.issues = issues.map((path) => ({
          path,
          message: "Required or invalid.",
        }));
        throw error;
      }

      const created = await repository.transaction(async (transaction) => {
        const timestamp = now();
        const visitorIpHash = ipHash(context.ipAddress);
        const recentSince = new Date(timestamp.getTime() - 3600000);
        if (
          (await repository.countRecentSubmissions(visitorIpHash, recentSince, {
            transaction,
          })) >= 5
        ) {
          throw new ApiError(
            429,
            "SUBMISSION_RATE_LIMITED",
            "Too many requests were submitted. Please try again later.",
          );
        }

        const phoneNormalized = normalizePhone(phone);
        const duplicateSince = new Date(timestamp.getTime() - 7 * 86400000);
        const duplicate = repository.findRecentDuplicate
          ? await repository.findRecentDuplicate(
              { phoneNormalized, email: null, since: duplicateSince },
              { transaction },
            )
          : null;

        const spamSignals = [];
        if (website) spamSignals.push("honeypot");
        const reviewStatus = spamSignals.length
          ? "spam-review"
          : duplicate
            ? "suspected-duplicate"
            : "new";

        const answers = {
          quickCallback: true,
          contactName,
          phone,
          ...(note ? { note } : {}),
        };

        const draft = await repository.createDraft(
          {
            id: randomUUID(),
            resumeTokenHash: hashToken(createOpaqueToken()),
            wizardVersion: 0,
            locale,
            answers,
            projectId: null,
            ...source,
            ipHash: visitorIpHash,
            userAgent: clean(context.userAgent, 500) || null,
            startedAt: timestamp,
            lastSavedAt: timestamp,
            expiresAt: timestamp,
            submittedAt: timestamp,
          },
          { transaction },
        );

        const inquiry = await repository.createInquiry(
          {
            id: randomUUID(),
            draftId: draft.id,
            wizardVersion: null,
            locale,
            projectId: null,
            customerId: null,
            createdByUserId: null,
            recordType: "lead",
            entrySource: "website",
            contactName,
            email: null,
            phone,
            phoneNormalized,
            company: null,
            projectType: null,
            summary: note,
            budgetRange: null,
            timeline: null,
            preferredContact: "phone",
            consent: true,
            marketingConsent: false,
            answers,
            ...source,
            sourcePath: source.sourcePath || `/${locale}`,
            utmSource: source.utmSource || "quick-callback",
            duplicateOfInquiryId: duplicate?.id || null,
            duplicateScore: duplicate ? 1 : 0,
            spamSignals,
            reviewStatus,
            submittedAt: timestamp,
            archivedAt: null,
          },
          { transaction },
        );

        await identityService.recordAudit(
          null,
          {
            action: "inquiry.quick-callback-submitted",
            entityType: "inquiry",
            entityId: inquiry.id,
            metadata: { reviewStatus },
          },
          context,
          { transaction },
        );

        return {
          id: inquiry.id,
          submittedAt: inquiry.submittedAt,
          projectType: null,
          reviewStatus: inquiry.reviewStatus,
          isQuickCallback: true,
        };
      });

      if (notificationsService && created.reviewStatus !== "spam-review") {
        Promise.resolve()
          .then(() => notificationsService.notifyNewInquiry(created))
          .catch((error) =>
            logger.error("Quick callback push dispatch failed", {
              name: error?.name || "Error",
            }),
          );
      }

      return { id: created.id, submittedAt: created.submittedAt };
    },
    async listStaff(actor) {
      if (!actor || !SALES_INTAKE_ROLES.has(actor.role))
        throw new ApiError(
          403,
          "FORBIDDEN",
          "You do not have permission to view inquiries.",
        );
      return (await repository.listInquiries()).map((item) => ({
        id: item.id,
        contactName: item.contactName,
        email: item.email,
        phone: item.phone,
        company: item.company,
        projectType: item.projectType,
        summary: item.summary,
        budgetRange: item.budgetRange,
        timeline: item.timeline,
        preferredContact: item.preferredContact,
        locale: item.locale,
        recordType: item.recordType || "lead",
        entrySource: item.entrySource || "website",
        reviewStatus: item.reviewStatus,
        sourcePath: item.sourcePath,
        submittedAt: item.submittedAt,
      }));
    },
  };
}
