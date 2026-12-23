import test from "node:test";
import assert from "node:assert/strict";
import { createInquiriesService } from "./inquiries.service.js";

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
    version: 1,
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
      return (
        state.inquiries.find(
          (item) => item.email === email && item.submittedAt >= since,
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
  budgetRange: "undecided",
  timeline: "one-three-months",
  contactName: "Test Person",
  email: "TEST@example.com",
  preferredContact: "email",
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

test("submissions normalize contact data, flag duplicates, and close the draft", async () => {
  const { service, repository, audits } = setup();
  const first = await newDraft(service);
  const submitted = await service.submit(first.draft.id, first.token, {
    answers: validAnswers,
  });
  assert.equal(repository.state.inquiries[0].email, "test@example.com");
  assert.equal(repository.state.inquiries[0].reviewStatus, "new");
  assert.equal(audits[0].event.entityId, submitted.id);
  await assert.rejects(
    () => service.getDraft(first.draft.id, first.token),
    (error) => error.code === "DRAFT_SUBMITTED",
  );

  const second = await newDraft(service, {}, { ipAddress: "127.0.0.2" });
  await service.submit(second.draft.id, second.token, {
    answers: validAnswers,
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
      answers: { ...validAnswers, email: `person${index}@example.com` },
    });
  }
  const blocked = await newDraft(service);
  await assert.rejects(
    () =>
      service.submit(blocked.draft.id, blocked.token, {
        answers: { ...validAnswers, email: "sixth@example.com" },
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
