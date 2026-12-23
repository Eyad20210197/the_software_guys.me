import test from "node:test";
import assert from "node:assert/strict";
import { createSalesService } from "./sales.service.js";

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
  const state = {
    users: [
      record({
        id: "10000000-0000-4000-8000-000000000010",
        displayName: "Sales One",
        email: "one@example.com",
        role: "sales-employee",
        isActive: true,
      }),
      record({
        id: "10000000-0000-4000-8000-000000000011",
        displayName: "Sales Two",
        email: "two@example.com",
        role: "sales-employee",
        isActive: true,
      }),
    ],
    inquiries: [
      record({
        id: "40000000-0000-4000-8000-000000000001",
        contactName: "Prospect",
        email: "prospect@example.com",
        phone: null,
        company: "Example",
        projectType: "web-app",
        summary: "A meaningful sales inquiry.",
        budgetRange: null,
        timeline: "exploring",
        preferredContact: "email",
        locale: "en",
        reviewStatus: "new",
        salesStatus: "unassigned",
        ownerId: null,
        customerId: null,
        customer: null,
        owner: null,
        sourcePath: "/",
        submittedAt: new Date("2026-09-06T10:00:00Z"),
        archivedAt: null,
        firstRespondedAt: null,
        answers: {},
        assignments: [],
        notes: [],
        followUps: [],
        deal: null,
      }),
    ],
    customers: [],
    assignments: [],
    notes: [],
    followUps: [],
    deals: [],
    histories: [],
    audits: [],
    lastInquiryFilters: null,
  };
  return {
    state,
    async transaction(callback) {
      return callback({ LOCK: { UPDATE: "UPDATE" } });
    },
    async listAssignees() {
      return state.users;
    },
    async findAssignee(id) {
      return (
        state.users.find((user) => user.id === id && user.isActive) || null
      );
    },
    async findAssigneesByIds(ids) {
      const set = new Set(ids);
      return state.users.filter((user) => set.has(user.id) && user.isActive);
    },
    async listInquiries(filters) {
      state.lastInquiryFilters = filters;
      const rows = state.inquiries.filter(
        (item) => !filters.ownerId || item.ownerId === filters.ownerId,
      );
      return { rows, count: rows.length };
    },
    async findInquiry(id) {
      return state.inquiries.find((item) => item.id === id) || null;
    },
    async findInquiriesByIds(ids) {
      const set = new Set(ids);
      return state.inquiries.filter((item) => set.has(item.id));
    },
    async createInquiry(values) {
      const item = record({
        assignments: [],
        notes: [],
        followUps: [],
        deal: null,
        owner: null,
        customer: null,
        createdBy: null,
        ...values,
      });
      state.inquiries.push(item);
      return item;
    },
    async findActiveInquiryDuplicate({ phoneNormalized, email }) {
      return (
        state.inquiries.find(
          (item) =>
            !item.archivedAt &&
            ((phoneNormalized && item.phoneNormalized === phoneNormalized) ||
              (email && item.email?.toLowerCase() === email.toLowerCase())),
        ) || null
      );
    },
    async findActiveInquiryDuplicatesBatch({ phones = [], emails = [] }) {
      const phoneSet = new Set(phones);
      const emailSet = new Set(emails.map((item) => item.toLowerCase()));
      const matchedPhones = new Set();
      const matchedEmails = new Set();
      for (const item of state.inquiries) {
        if (item.archivedAt) continue;
        if (item.phoneNormalized && phoneSet.has(item.phoneNormalized)) {
          matchedPhones.add(item.phoneNormalized);
        }
        if (item.email && emailSet.has(item.email.toLowerCase())) {
          matchedEmails.add(item.email.toLowerCase());
        }
      }
      return { phones: matchedPhones, emails: matchedEmails };
    },
    async updateInquiry(item, values) {
      return item.update(values);
    },
    async findActiveCustomerByEmail(email) {
      if (!email) return null;
      return (
        state.customers.find(
          (item) =>
            item.email?.toLowerCase() === email.toLowerCase() &&
            !item.archivedAt,
        ) || null
      );
    },
    async findActiveCustomerByPhone(phoneNormalized) {
      if (!phoneNormalized) return null;
      return (
        state.customers.find(
          (item) =>
            item.phoneNormalized === phoneNormalized && !item.archivedAt,
        ) || null
      );
    },
    async findCustomer(id) {
      return state.customers.find((item) => item.id === id) || null;
    },
    async createCustomer(values) {
      const item = record(values);
      state.customers.push(item);
      return item;
    },
    async updateCustomer(item, values) {
      return item.update(values);
    },
    async reassignInquiryWork(inquiryId, ownerId) {
      for (const item of [...state.deals, ...state.followUps])
        if (item.inquiryId === inquiryId) item.ownerId = ownerId;
    },
    async createAssignment(values) {
      const item = record({ ...values, createdAt: new Date() });
      state.assignments.push(item);
      return item;
    },
    async createNote(values) {
      const item = record({ ...values, createdAt: new Date() });
      state.notes.push(item);
      return item;
    },
    async createFollowUp(values) {
      const item = record(values);
      state.followUps.push(item);
      return item;
    },
    async findFollowUp(id) {
      return state.followUps.find((item) => item.id === id) || null;
    },
    async updateFollowUp(item, values) {
      return item.update(values);
    },
    async createDeal(values) {
      const item = record({ ...values, stageHistory: [] });
      state.deals.push(item);
      return item;
    },
    async findDeal(id) {
      return state.deals.find((item) => item.id === id) || null;
    },
    async updateDeal(item, values) {
      return item.update(values);
    },
    async setInquirySalesStatus(inquiryId, salesStatus) {
      const inquiry = state.inquiries.find((item) => item.id === inquiryId);
      if (inquiry) inquiry.salesStatus = salesStatus;
    },
    async createStageHistory(values) {
      const item = record({ ...values, createdAt: new Date() });
      state.histories.push(item);
      return item;
    },
    async listCustomers() {
      return state.customers;
    },
    async listFollowUps() {
      return state.followUps;
    },
    async listDeals() {
      return state.deals;
    },
    async claimDueFollowUpReminders({ dueBefore, dueAfter, claimedAt }) {
      const due = state.followUps.filter(
        (item) =>
          item.status === "pending" &&
          !item.reminderSentAt &&
          new Date(item.dueAt) <= dueBefore &&
          new Date(item.dueAt) >= dueAfter,
      );
      for (const item of due) item.reminderSentAt = claimedAt;
      return due.map((item) => ({
        id: item.id,
        inquiryId: item.inquiryId,
        ownerId: item.ownerId,
        kind: item.kind,
        dueAt: item.dueAt,
      }));
    },
  };
}

const manager = {
  id: "10000000-0000-4000-8000-000000000020",
  displayName: "Manager",
  email: "manager@example.com",
  role: "sales-manager",
};
const admin = {
  ...manager,
  id: "10000000-0000-4000-8000-000000000021",
  role: "platform-admin",
};

function setup(options = {}) {
  const repository = memoryRepository();
  const identity = {
    async recordAudit(actor, event) {
      repository.state.audits.push({ actor, event });
    },
  };
  const pushEvents = [];
  const notificationsService = options.notificationsService ?? {
    isEnabled: () => true,
    async notifyInquiryAssigned(payload) {
      pushEvents.push({ type: "assigned", ...payload });
      return { delivered: 1 };
    },
    async notifyLeadsAssignedBulk(payload) {
      pushEvents.push({ type: "bulk-assigned", ...payload });
      return { delivered: 1 };
    },
    async notifyFollowUpReminder(followUp) {
      pushEvents.push({ type: "follow-up", followUp });
      return { delivered: 1 };
    },
  };
  return {
    repository,
    pushEvents,
    service: createSalesService(repository, identity, {
      now: options.now || (() => new Date("2026-09-06T12:00:00Z")),
      notificationsService,
      logger: { error() {} },
    }),
  };
}

test("manager assignment links a customer and records history and audit transactionally", async () => {
  const { repository, service } = setup();
  const inquiry = repository.state.inquiries[0];
  const assignee = repository.state.users[0];
  const result = await service.assign(manager, inquiry.id, assignee.id);
  assert.equal(result.inquiry.ownerId, assignee.id);
  assert.equal(inquiry.salesStatus, "assigned");
  assert.equal(repository.state.customers.length, 1);
  assert.equal(inquiry.customerId, repository.state.customers[0].id);
  assert.equal(repository.state.assignments[0].assigneeId, assignee.id);
  assert.equal(repository.state.audits[0].event.action, "inquiry.assigned");
});

test("employees see only their own records and inaccessible IDs remain ambiguous", async () => {
  const { repository, service } = setup();
  const inquiry = repository.state.inquiries[0];
  inquiry.ownerId = repository.state.users[0].id;
  const own = await service.getInquiry(repository.state.users[0], inquiry.id);
  assert.equal(own.id, inquiry.id);
  await assert.rejects(
    () => service.getInquiry(repository.state.users[1], inquiry.id),
    (error) => error.code === "SALES_RECORD_NOT_FOUND" && error.status === 404,
  );
  await service.listInquiries(repository.state.users[1], {
    page: 1,
    pageSize: 20,
  });
  assert.equal(
    repository.state.lastInquiryFilters.ownerId,
    repository.state.users[1].id,
  );
});

test("assigned employees can schedule and complete follow-ups", async () => {
  const { repository, service } = setup();
  const inquiry = repository.state.inquiries[0];
  const employee = repository.state.users[0];
  inquiry.ownerId = employee.id;
  inquiry.customerId = "50000000-0000-4000-8000-000000000001";
  const followUp = await service.createFollowUp(employee, inquiry.id, {
    kind: "call",
    notes: "Discuss requirements",
    dueAt: new Date("2026-09-08T10:00:00Z"),
  });
  assert.equal(followUp.status, "pending");
  const completed = await service.updateFollowUpStatus(
    employee,
    followUp.id,
    "completed",
  );
  assert.equal(completed.status, "completed");
  assert.ok(completed.completedAt instanceof Date);
  await assert.rejects(
    () =>
      service.updateFollowUpStatus(
        repository.state.users[1],
        followUp.id,
        "cancelled",
      ),
    (error) => error.code === "SALES_RECORD_NOT_FOUND",
  );
});

test("deal creation and stage changes preserve immutable stage history", async () => {
  const { repository, service } = setup();
  const inquiry = repository.state.inquiries[0];
  const employee = repository.state.users[0];
  inquiry.ownerId = employee.id;
  inquiry.customerId = "50000000-0000-4000-8000-000000000001";
  const deal = await service.createDeal(employee, inquiry.id, {
    title: "Operations platform",
    valueAmount: 75000,
    currency: "EGP",
  });
  assert.equal(deal.stage, "discovery");
  assert.equal(inquiry.salesStatus, "qualified");
  await service.updateDealStage(employee, deal.id, { stage: "proposal" });
  assert.deepEqual(
    repository.state.histories.map((item) => [item.fromStage, item.toStage]),
    [
      [null, "discovery"],
      ["discovery", "proposal"],
    ],
  );
  await assert.rejects(
    () => service.updateDealStage(employee, deal.id, { stage: "lost" }),
    (error) => error.code === "LOST_REASON_REQUIRED",
  );
});

test("only managers can archive and restore sales lifecycle records", async () => {
  const { repository, service } = setup();
  const inquiry = repository.state.inquiries[0];
  inquiry.ownerId = repository.state.users[0].id;
  await assert.rejects(
    () =>
      service.setInquiryArchived(repository.state.users[0], inquiry.id, true),
    (error) => error.code === "FORBIDDEN",
  );
  await service.setInquiryArchived(admin, inquiry.id, true);
  assert.ok(inquiry.archivedAt instanceof Date);
  await service.setInquiryArchived(manager, inquiry.id, false);
  assert.equal(inquiry.archivedAt, null);
});

test("marketing roles cannot access private sales records", async () => {
  const { service } = setup();
  const marketing = {
    id: "10000000-0000-4000-8000-000000000030",
    role: "marketing-manager",
  };
  await assert.rejects(
    () => service.listInquiries(marketing, { page: 1, pageSize: 20 }),
    (error) => error.code === "FORBIDDEN",
  );
  await assert.rejects(
    () => service.listCustomers(marketing, {}),
    (error) => error.code === "FORBIDDEN",
  );
  await assert.rejects(
    () => service.listDeals(marketing, {}),
    (error) => error.code === "FORBIDDEN",
  );
});

test("assignment and due follow-up reminders trigger push notifications without duplicating", async () => {
  const { repository, service, pushEvents } = setup();
  const inquiry = repository.state.inquiries[0];
  const employee = repository.state.users[0];

  await service.assign(manager, inquiry.id, employee.id);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pushEvents.length, 1);
  assert.equal(pushEvents[0].type, "assigned");
  assert.equal(pushEvents[0].assigneeId, employee.id);

  await service.createFollowUp(employee, inquiry.id, {
    kind: "whatsapp",
    notes: "Confirm scope",
    dueAt: new Date("2026-09-06T12:10:00Z"),
  });
  await service.createFollowUp(employee, inquiry.id, {
    kind: "call",
    notes: "Later follow-up",
    dueAt: new Date("2026-09-07T12:00:00Z"),
  });

  const firstPass = await service.dispatchDueFollowUpReminders({
    leadMinutes: 15,
  });
  assert.deepEqual(firstPass, { claimed: 1, delivered: 1 });
  assert.equal(pushEvents.length, 2);
  assert.equal(pushEvents[1].type, "follow-up");

  const secondPass = await service.dispatchDueFollowUpReminders({
    leadMinutes: 15,
  });
  assert.deepEqual(secondPass, { claimed: 0, delivered: 0 });
});

test("managers and employees can add single leads/customers without email or project details", async () => {
  const { repository, service, pushEvents } = setup();
  const rep1 = repository.state.users[0];
  const rep2 = repository.state.users[1];

  // Manager adds unassigned lead with phone only (no email, no summary/what they want)
  const unassigned = await service.createLead(manager, {
    contactName: "Omar Khaled",
    phone: "\u202A٠١٠ ١٢٣٤–٥٦٧٨\u202C",
    recordType: "lead",
  });
  assert.equal(unassigned.inquiry.salesStatus, "unassigned");
  assert.equal(unassigned.inquiry.email, null);
  assert.equal(unassigned.inquiry.phone, "010 1234-5678");
  assert.equal(unassigned.inquiry.summary, null);
  assert.equal(unassigned.inquiry.entrySource, "manual");
  assert.equal(unassigned.inquiry.recordType, "lead");

  // Assigning that phone-only lead works and links a customer without email
  await service.assign(manager, unassigned.inquiry.id, rep1.id);
  assert.equal(repository.state.customers.length, 1);
  assert.equal(repository.state.customers[0].email, null);
  assert.equal(repository.state.customers[0].phoneNormalized, "01012345678");

  // Manager adds a Customer directly assigned to rep2 with optional needs
  const direct = await service.createLead(manager, {
    contactName: "Nadia Mostafa",
    phone: "+20 111 222 3333",
    company: "Nadia Retail",
    recordType: "customer",
    projectType: "ecommerce",
    summary: "Wants online ordering with WhatsApp checkout",
    assigneeId: rep2.id,
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(direct.inquiry.recordType, "customer");
  assert.equal(direct.inquiry.ownerId, rep2.id);
  assert.equal(direct.inquiry.salesStatus, "assigned");
  assert.equal(
    pushEvents.some((e) => e.type === "assigned" && e.assigneeId === rep2.id),
    true,
  );

  // Employee adds a lead -> auto-assigned to self, cannot assign to another rep
  const selfLead = await service.createLead(rep1, {
    contactName: "Self Contact",
    phone: "01234567890",
  });
  assert.equal(selfLead.inquiry.ownerId, rep1.id);
  assert.equal(selfLead.inquiry.salesStatus, "assigned");

  await assert.rejects(
    () =>
      service.createLead(rep1, {
        contactName: "Forbidden Assign",
        phone: "01234567891",
        assigneeId: rep2.id,
      }),
    (error) => error.code === "FORBIDDEN",
  );
});

test("bulk import supports round-robin distribution, skips duplicates, reports invalid rows, and batches push alerts", async () => {
  const { repository, service, pushEvents } = setup();
  const rep1 = repository.state.users[0];
  const rep2 = repository.state.users[1];

  const result = await service.bulkCreateLeads(manager, {
    defaultRecordType: "lead",
    defaultLocale: "ar",
    assignmentMode: "round-robin",
    assigneeIds: [rep1.id, rep2.id],
    skipDuplicates: true,
    items: [
      { contactName: "Lead One", phone: "01000000001", summary: "Website" },
      { contactName: "Lead Two", phone: "01000000002" },
      { contactName: "Lead Two Dup", phone: "010-0000-0002" },
      { contactName: "Lead Three", phone: "01000000003", recordType: "customer" },
      { contactName: "", phone: "01000000004" },
      { contactName: "Bad Phone", phone: "123" },
    ],
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(result.createdCount, 3);
  assert.equal(result.skippedDuplicatesCount, 1);
  assert.equal(result.invalidCount, 2);
  assert.deepEqual(
    result.items.map((item) => item.ownerId),
    [rep1.id, rep2.id, rep1.id],
  );
  assert.equal(result.items[2].recordType, "customer");
  assert.equal(result.items[0].entrySource, "bulk-import");

  const bulkPushes = pushEvents.filter((item) => item.type === "bulk-assigned");
  assert.equal(bulkPushes.length, 2);
  assert.equal(
    bulkPushes.find((item) => item.assigneeId === rep1.id).count,
    2,
  );
  assert.equal(
    bulkPushes.find((item) => item.assigneeId === rep2.id).count,
    1,
  );

  // Sales employee cannot bulk import
  await assert.rejects(
    () =>
      service.bulkCreateLeads(rep1, {
        items: [{ contactName: "Blocked", phone: "01099999999" }],
      }),
    (error) => error.code === "FORBIDDEN",
  );
});

test("bulk assign and inline lead detail updates work transactionally", async () => {
  const { repository, service, pushEvents } = setup();
  const rep1 = repository.state.users[0];

  const a = await service.createLead(manager, {
    contactName: "Batch A",
    phone: "01500000001",
  });
  const b = await service.createLead(manager, {
    contactName: "Batch B",
    phone: "01500000002",
  });

  const bulkResult = await service.bulkAssign(manager, {
    inquiryIds: [a.inquiry.id, b.inquiry.id],
    assigneeId: rep1.id,
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(bulkResult.assignedCount, 2);
  assert.equal(
    pushEvents.some(
      (item) =>
        item.type === "bulk-assigned" &&
        item.assigneeId === rep1.id &&
        item.count === 2,
    ),
    true,
  );

  // Assigned employee can update "what they want" and switch Lead -> Customer
  const updated = await service.updateLead(rep1, a.inquiry.id, {
    recordType: "customer",
    projectType: "mobile-app",
    summary: "Confirmed iOS + Android delivery app",
    email: "batcha@example.com",
  });
  assert.equal(updated.recordType, "customer");
  assert.equal(updated.projectType, "mobile-app");
  assert.equal(updated.summary, "Confirmed iOS + Android delivery app");
  assert.equal(updated.email, "batcha@example.com");
  const linkedCustomer = repository.state.customers.find(
    (c) => c.id === updated.customer.id,
  );
  assert.equal(linkedCustomer.email, "batcha@example.com");
});
