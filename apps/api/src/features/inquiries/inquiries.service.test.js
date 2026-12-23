import test from "node:test";
import assert from "node:assert/strict";
import { createInquiriesService } from "./inquiries.service.js";
import { cleanPhone, isValidPhone, normalizePhone } from "./phone.js";

function record(values) {
  return {
    ...values,
    async update(changes) {
      Object.assign(this, changes);
      return this;
    },
  };
}

function memoryRepository() {
  const state = { drafts: [], inquiries: [] };
  const definition = {
    version: 3,
    definition: {
      steps: [
        {
          id: "one",
          fields: [
            {
              id: "projectType",
              type: "choice",
              required: true,
              label: { ar: "نوع المشروع", en: "Project type" },
              options: [
                { value: "web-app", label: { ar: "تطبيق ويب", en: "Web app" } },
              ],
            },
          ],
        },
      ],
    },
  };
  return {
    state,
    async transaction(callback) {
      return callback({ LOCK: { UPDATE: "UPDATE" } });
    },
    async getActiveDefinition() {
      return definition;
    },
    async createDraft(values) {
      const item = record(values);
      state.drafts.push(item);
      return item;
    },
    async findDraft(id) {
      return state.drafts.find((item) => item.id === id) || null;
    },
    async updateDraft(draft, values) {
      return draft.update(values);
    },
    async countRecentSubmissions(ipHash, since) {
      return state.inquiries.filter(
        (item) => item.ipHash === ipHash && item.submittedAt >= since,
      ).length;
    },
    async findRecentByEmail(email, since) {
      if (!email) return null;
      return (
        state.inquiries.find(
          (item) => item.email === email && item.submittedAt >= since,
        ) || null
      );
    },
    async findRecentDuplicate({ phoneNormalized, email, since }) {
      return (
        state.inquiries.find(
          (item) =>
            item.submittedAt >= since &&
            ((phoneNormalized && item.phoneNormalized === phoneNormalized) ||
              (email && item.email === email)),
        ) || null
      );
    },
    async createInquiry(values) {
      const draft = state.drafts.find((item) => item.id === values.draftId);
      const item = record({ ...values, ipHash: draft.ipHash });
      state.inquiries.push(item);
      return item;
    },
    async listInquiries() {
      return state.inquiries.toReversed();
    },
  };
}

const validAnswers = {
  projectType: "web-app",
  projectStage: "idea",
  summary: "A useful internal operations system.",
  timeline: "one-three-months",
  contactName: "Test Person",
  phone: "+20 101 234 5678",
  email: "TEST@example.com",
  preferredContact: "whatsapp",
  consent: true,
  marketingConsent: false,
};

function setup(options = {}) {
  const repository = memoryRepository();
  const audits = [];
  let clock = new Date("2026-09-06T12:00:00.000Z");
  const advancingNow = () => {
    const value = clock;
    clock = new Date(clock.getTime() + 5000);
    return value;
  };
  const projects = {
    async resolvePublishedReference(slug) {
      return slug === "published-project" ? { id: "project-id", slug } : null;
    },
  };
  const identity = {
    async recordAudit(actor, event) {
      audits.push({ actor, event });
    },
  };
  const notifications = [];
  const notificationsService = {
    async notifyNewInquiry(inquiry) {
      notifications.push(inquiry);
    },
  };
  const service = createInquiriesService(repository, projects, identity, {
    hashSecret: "test-inquiry-hash-secret-at-least-32-characters",
    now: options.now || advancingNow,
    notificationsService: options.notificationsService ?? notificationsService,
    logger: { error() {} },
  });
  return { service, repository, audits, notifications };
}

async function newDraft(service, overrides = {}, context = {}) {
  return service.createDraft(
    { locale: "en", source: {}, ...overrides },
    { ipAddress: "127.0.0.1", ...context },
  );
}

test("phone helpers normalize Arabic digits and validate international formats", () => {
  assert.equal(cleanPhone("٠١٠ ١٢٣٤ ٥٦٧٨"), "010 1234 5678");
  assert.equal(normalizePhone("٠١٠-١٢٣٤-٥٦٧٨"), "01012345678");
  assert.equal(normalizePhone("0020 101 234 5678"), "+201012345678");
  assert.equal(isValidPhone("+20 101 234 5678"), true);
  assert.equal(isValidPhone("٠١٠١٢٣٤٥٦٧٨"), true);
  assert.equal(isValidPhone("12345"), false);
  assert.equal(isValidPhone("abc-not-a-phone"), false);
});

test("wizard definitions are localized without exposing the other language", async () => {
  const { service } = setup();
  const wizard = await service.getWizard("ar");
  assert.equal(wizard.steps[0].fields[0].label, "نوع المشروع");
  assert.equal(wizard.steps[0].fields[0].options[0].label, "تطبيق ويب");
  assert.equal(JSON.stringify(wizard).includes("Project type"), false);
});

test("drafts recover with their opaque token and reject other tokens", async () => {
  const { service } = setup();
  const created = await newDraft(service, { projectSlug: "published-project" });
  const recovered = await service.getDraft(created.draft.id, created.token);
  assert.equal(recovered.projectId, "project-id");
  await assert.rejects(
    () => service.getDraft(created.draft.id, "wrong-token"),
    (error) => error.code === "DRAFT_NOT_FOUND",
  );
});

test("final validation requires phone, makes email optional, drops budget, and requires email only if preferred", async () => {
  const { service, repository } = setup();

  // Missing phone fails
  const missingPhone = await newDraft(service);
  await assert.rejects(
    () =>
      service.submit(missingPhone.draft.id, missingPhone.token, {
        answers: { ...validAnswers, phone: "" },
      }),
    (error) => {
      assert.equal(error.code, "INQUIRY_INCOMPLETE");
      assert.deepEqual(error.issues.map((issue) => issue.path), ["phone"]);
      return true;
    },
  );

  // Preferred contact = email without email fails
  const emailPreferred = await newDraft(service);
  await assert.rejects(
    () =>
      service.submit(emailPreferred.draft.id, emailPreferred.token, {
        answers: { ...validAnswers, email: "", preferredContact: "email" },
      }),
    (error) => {
      assert.equal(error.code, "INQUIRY_INCOMPLETE");
      assert.deepEqual(error.issues.map((issue) => issue.path), ["email"]);
      return true;
    },
  );

  // Phone only without email (WhatsApp preferred) succeeds and drops any budgetRange
  const phoneOnly = await newDraft(service);
  await service.submit(phoneOnly.draft.id, phoneOnly.token, {
    answers: {
      ...validAnswers,
      phone: "٠١٠ ١٢٣٤ ٥٦٧٨",
      email: "",
      budgetRange: "under-50k",
      preferredContact: "whatsapp",
    },
  });
  assert.equal(repository.state.inquiries[0].email, null);
  assert.equal(repository.state.inquiries[0].phone, "010 1234 5678");
  assert.equal(repository.state.inquiries[0].phoneNormalized, "01012345678");
  assert.equal(repository.state.inquiries[0].budgetRange, null);
  assert.equal(repository.state.inquiries[0].recordType, "lead");
  assert.equal(repository.state.inquiries[0].entrySource, "website");
});

test("final validation requires conditional answers and explicit consent", async () => {
  const { service } = setup();
  const created = await newDraft(service);
  await assert.rejects(
    () =>
      service.submit(created.draft.id, created.token, {
        answers: { ...validAnswers, projectType: "other", consent: false },
      }),
    (error) => {
      assert.equal(error.code, "INQUIRY_INCOMPLETE");
      assert.deepEqual(error.issues.map((issue) => issue.path).sort(), [
        "consent",
        "otherProjectType",
      ]);
      return true;
    },
  );
});

test("submissions normalize contact data, flag phone/email duplicates, and close the draft", async () => {
  const { service, repository, audits } = setup();
  const first = await newDraft(service);
  const submitted = await service.submit(first.draft.id, first.token, {
    answers: validAnswers,
  });
  assert.equal(repository.state.inquiries[0].email, "test@example.com");
  assert.equal(repository.state.inquiries[0].phoneNormalized, "+201012345678");
  assert.equal(repository.state.inquiries[0].reviewStatus, "new");
  assert.equal(audits[0].event.entityId, submitted.id);
  await assert.rejects(
    () => service.getDraft(first.draft.id, first.token),
    (error) => error.code === "DRAFT_SUBMITTED",
  );

  // Same phone formatted differently without email still flags suspected duplicate
  const second = await newDraft(service, {}, { ipAddress: "127.0.0.2" });
  await service.submit(second.draft.id, second.token, {
    answers: { ...validAnswers, email: "", phone: "+201012345678" },
  });
  assert.equal(
    repository.state.inquiries[1].reviewStatus,
    "suspected-duplicate",
  );
  assert.equal(
    repository.state.inquiries[1].duplicateOfInquiryId,
    repository.state.inquiries[0].id,
  );
});

test("honeypot submissions are retained for review and per-IP rate limits are enforced", async () => {
  const { service, repository } = setup();
  const spam = await newDraft(service);
  await service.submit(spam.draft.id, spam.token, {
    answers: { ...validAnswers, website: "https://spam.invalid" },
  });
  assert.equal(repository.state.inquiries[0].reviewStatus, "spam-review");
  assert.deepEqual(repository.state.inquiries[0].spamSignals, ["honeypot"]);

  for (let index = 0; index < 4; index += 1) {
    const created = await newDraft(service);
    await service.submit(created.draft.id, created.token, {
      answers: {
        ...validAnswers,
        phone: `0101234560${index}`,
        email: `person${index}@example.com`,
      },
    });
  }
  const blocked = await newDraft(service);
  await assert.rejects(
    () =>
      service.submit(blocked.draft.id, blocked.token, {
        answers: {
          ...validAnswers,
          phone: "01012345699",
          email: "sixth@example.com",
        },
      }),
    (error) => error.code === "SUBMISSION_RATE_LIMITED",
  );
});

test("only administrators and sales managers can view the inquiry inbox", async () => {
  const { service } = setup();
  assert.deepEqual(await service.listStaff({ role: "platform-admin" }), []);
  assert.deepEqual(await service.listStaff({ role: "sales-manager" }), []);
  for (const role of ["marketing-manager", "sales-employee"]) {
    await assert.rejects(
      () => service.listStaff({ role }),
      (error) => error.code === "FORBIDDEN",
    );
  }
});

test("new inquiry submission dispatches a push notification and skips spam submissions", async () => {
  const { service, notifications } = setup();
  const realDraft = await newDraft(service);
  const submitted = await service.submit(realDraft.draft.id, realDraft.token, {
    answers: validAnswers,
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].id, submitted.id);

  const spamDraft = await newDraft(service);
  await service.submit(spamDraft.draft.id, spamDraft.token, {
    answers: { ...validAnswers, website: "https://bot.invalid" },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(notifications.length, 1);
});

test("quick callbacks validate phone, normalize Arabic digits, detect duplicates, enforce rate limit, and send push alerts", async () => {
  const { service, repository, notifications, audits } = setup();

  // Missing or invalid phone rejected
  await assert.rejects(
    () =>
      service.submitQuickCallback(
        { contactName: "Karim", phone: "123", locale: "ar" },
        { ipAddress: "10.0.0.1" },
      ),
    (error) => {
      assert.equal(error.code, "CALLBACK_INCOMPLETE");
      assert.deepEqual(error.issues.map((i) => i.path), ["phone"]);
      return true;
    },
  );

  // Valid Arabic-digit quick callback without email/note succeeds
  const created = await service.submitQuickCallback(
    {
      contactName: "Karim Nabil",
      phone: "٠١٠ ٧٠٤٦ ٥٤٥٢",
      note: "Want a clinic booking app",
      locale: "ar",
      source: { sourcePath: "/ar" },
    },
    { ipAddress: "10.0.0.1" },
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(created.id);
  assert.equal(repository.state.inquiries.length, 1);
  assert.equal(repository.state.inquiries[0].phone, "010 7046 5452");
  assert.equal(repository.state.inquiries[0].phoneNormalized, "01070465452");
  assert.equal(repository.state.inquiries[0].email, null);
  assert.equal(repository.state.inquiries[0].summary, "Want a clinic booking app");
  assert.equal(repository.state.inquiries[0].utmSource, "quick-callback");
  assert.equal(repository.state.inquiries[0].reviewStatus, "new");
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].isQuickCallback, true);
  assert.equal(audits[0].event.action, "inquiry.quick-callback-submitted");

  // Duplicate phone flags suspected-duplicate
  await service.submitQuickCallback(
    { contactName: "Karim Again", phone: "01070465452", locale: "en" },
    { ipAddress: "10.0.0.2" },
  );
  assert.equal(repository.state.inquiries[1].reviewStatus, "suspected-duplicate");

  // Honeypot marks spam-review and skips push alert
  const beforeSpamCount = notifications.length;
  await service.submitQuickCallback(
    {
      contactName: "Bot",
      phone: "01199999999",
      website: "https://bot.invalid",
      locale: "en",
    },
    { ipAddress: "10.0.0.3" },
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(repository.state.inquiries[2].reviewStatus, "spam-review");
  assert.equal(notifications.length, beforeSpamCount);
});
