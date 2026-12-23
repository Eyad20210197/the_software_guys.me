import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../app.js";
import { ApiError } from "../identity/identity.errors.js";
import { createSalesService } from "./sales.service.js";
import { createSalesRouter } from "./sales.routes.js";

function record(values) {
  return {
    ...values,
    async update(changes) {
      Object.assign(this, changes);
      return this;
    },
  };
}

async function withSalesServer(run) {
  const managerUser = {
    id: "10000000-0000-4000-8000-000000000020",
    displayName: "Sales Manager",
    email: "mgr@example.com",
    role: "sales-manager",
    isActive: true,
  };
  const repUser = {
    id: "10000000-0000-4000-8000-000000000010",
    displayName: "Sales Rep",
    email: "rep@example.com",
    role: "sales-employee",
    isActive: true,
  };
  const marketingUser = {
    id: "10000000-0000-4000-8000-000000000030",
    displayName: "Marketing",
    email: "mkt@example.com",
    role: "marketing-manager",
    isActive: true,
  };
  const tokens = new Map([
    ["mgr", managerUser],
    ["rep", repUser],
    ["mkt", marketingUser],
  ]);

  const state = {
    users: [managerUser, repUser],
    inquiries: [],
    customers: [],
    assignments: [],
    audits: [],
  };

  const repository = {
    async transaction(cb) {
      return cb({ LOCK: { UPDATE: "UPDATE" } });
    },
    async listAssignees() {
      return state.users;
    },
    async findAssignee(id) {
      return state.users.find((u) => u.id === id && u.isActive) || null;
    },
    async findAssigneesByIds(ids) {
      const set = new Set(ids);
      return state.users.filter((u) => set.has(u.id) && u.isActive);
    },
    async listInquiries({ ownerId, recordType, entrySource }) {
      const rows = state.inquiries.filter(
        (item) =>
          (!ownerId || item.ownerId === ownerId) &&
          (!recordType || item.recordType === recordType) &&
          (!entrySource || item.entrySource === entrySource),
      );
      return { rows, count: rows.length };
    },
    async findInquiry(id) {
      return state.inquiries.find((i) => i.id === id) || null;
    },
    async findInquiriesByIds(ids) {
      const set = new Set(ids);
      return state.inquiries.filter((i) => set.has(i.id));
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
      const emailSet = new Set(emails.map((e) => e.toLowerCase()));
      return {
        phones: new Set(
          state.inquiries
            .map((i) => i.phoneNormalized)
            .filter((p) => p && phoneSet.has(p)),
        ),
        emails: new Set(
          state.inquiries
            .map((i) => i.email?.toLowerCase())
            .filter((e) => e && emailSet.has(e)),
        ),
      };
    },
    async updateInquiry(item, values) {
      return item.update(values);
    },
    async findActiveCustomerByEmail(email) {
      if (!email) return null;
      return (
        state.customers.find(
          (c) => c.email?.toLowerCase() === email.toLowerCase() && !c.archivedAt,
        ) || null
      );
    },
    async findActiveCustomerByPhone(phoneNormalized) {
      if (!phoneNormalized) return null;
      return (
        state.customers.find(
          (c) => c.phoneNormalized === phoneNormalized && !c.archivedAt,
        ) || null
      );
    },
    async createCustomer(values) {
      const item = record(values);
      state.customers.push(item);
      return item;
    },
    async updateCustomer(item, values) {
      return item.update(values);
    },
    async reassignInquiryWork() {},
    async createAssignment(values) {
      const item = record({ ...values, createdAt: new Date() });
      state.assignments.push(item);
      return item;
    },
    async listCustomers() {
      return state.customers;
    },
    async listFollowUps() {
      return [];
    },
    async listDeals() {
      return [];
    },
  };

  const identityService = {
    async authenticate(token) {
      const user = tokens.get(token);
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in required.");
      return { user };
    },
    async recordAudit(actor, event) {
      state.audits.push({ actor, event });
    },
  };

  const salesService = createSalesService(repository, identityService, {
    now: () => new Date("2026-12-23T12:00:00Z"),
  });
  const salesRouter = createSalesRouter(salesService, identityService, {
    cookieName: "tsg_session",
  });

  const app = createApp({
    webOrigin: "http://localhost:3000",
    checkDatabase: async () => {},
    salesRouter,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`, {
      managerUser,
      repUser,
    });
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("sales lead creation, bulk import, bulk assign, and detail edit routes enforce RBAC and validation", async () => {
  await withSalesServer(async (url, { repUser }) => {
    const headers = (token) => ({
      "Content-Type": "application/json",
      Cookie: `tsg_session=${token}`,
      Origin: "http://localhost:3000",
    });

    // Marketing cannot create leads
    const mktRes = await fetch(`${url}/api/v1/staff/sales/leads`, {
      method: "POST",
      headers: headers("mkt"),
      body: JSON.stringify({ contactName: "No Access", phone: "01012345678" }),
    });
    assert.equal(mktRes.status, 403);

    // Manager creates a single phone-only lead (no email, no needs)
    const createRes = await fetch(`${url}/api/v1/staff/sales/leads`, {
      method: "POST",
      headers: headers("mgr"),
      body: JSON.stringify({
        contactName: "Tarek Adel",
        phone: "01012345678",
        recordType: "lead",
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;
    assert.equal(created.inquiry.contactName, "Tarek Adel");
    assert.equal(created.inquiry.email, null);
    assert.equal(created.inquiry.summary, null);

    // Manager bulk imports > 100KB payload safely (tests 1mb route body parser)
    const bulkItems = Array.from({ length: 120 }, (_, i) => ({
      contactName: `Contact ${i + 1}`,
      phone: `0109000${String(i).padStart(4, "0")}`,
      summary: "Needs a custom operations portal ".repeat(30),
    }));
    const bulkRes = await fetch(`${url}/api/v1/staff/sales/leads/bulk`, {
      method: "POST",
      headers: headers("mgr"),
      body: JSON.stringify({
        items: bulkItems,
        defaultRecordType: "customer",
        assignmentMode: "unassigned",
        skipDuplicates: true,
      }),
    });
    assert.equal(bulkRes.status, 201);
    const bulkData = (await bulkRes.json()).data;
    assert.equal(bulkData.createdCount, 120);

    // Employee cannot bulk assign
    const empBulkAssign = await fetch(
      `${url}/api/v1/staff/sales/inquiries/bulk-assign`,
      {
        method: "POST",
        headers: headers("rep"),
        body: JSON.stringify({
          inquiryIds: [created.inquiry.id],
          assigneeId: repUser.id,
        }),
      },
    );
    assert.equal(empBulkAssign.status, 403);

    // Manager bulk assigns lead to rep
    const mgrBulkAssign = await fetch(
      `${url}/api/v1/staff/sales/inquiries/bulk-assign`,
      {
        method: "POST",
        headers: headers("mgr"),
        body: JSON.stringify({
          inquiryIds: [created.inquiry.id],
          assigneeId: repUser.id,
        }),
      },
    );
    assert.equal(mgrBulkAssign.status, 200);
    assert.equal((await mgrBulkAssign.json()).data.assignedCount, 1);

    // Rep updates what the customer wants via PATCH
    const patchRes = await fetch(
      `${url}/api/v1/staff/sales/inquiries/${created.inquiry.id}`,
      {
        method: "PATCH",
        headers: headers("rep"),
        body: JSON.stringify({
          recordType: "customer",
          projectType: "website",
          summary: "Bilingual company website with booking",
        }),
      },
    );
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()).data.inquiry;
    assert.equal(patched.recordType, "customer");
    assert.equal(patched.projectType, "website");
    assert.equal(patched.summary, "Bilingual company website with booking");
  });
});
