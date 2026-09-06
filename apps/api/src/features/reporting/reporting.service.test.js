import test from "node:test";
import assert from "node:assert/strict";
import { createReportingService } from "./reporting.service.js";

function repository() {
  const captured = [];
  return {
    captured,
    async pruneEvents() {},
    async createEvent(value) { captured.push(value); },
    async visitorSummary() { return [{ eventName: "page_view", count: 10, uniqueVisitors: 7 }]; },
    async inquirySummary(from, to, ownerId) { return { total: ownerId ? 2 : 5, responded: 3, averageResponseHours: 4 }; },
    async sourceSummary() { return [{ source: "direct", count: 5 }]; },
    async followUpSummary() { return [{ status: "completed", count: 2 }]; },
    async dealSummary() { return [{ stage: "won", currency: "EGP", count: 1, value: 1000 }]; },
  };
}
const range = { from: new Date("2026-08-01"), to: new Date("2026-08-31"), toExclusive: new Date("2026-09-01") };

test("capture stores only normalized privacy-conscious event data", async () => {
  const repo = repository();
  const service = createReportingService(repo, { secret: "test-secret", now: () => new Date("2026-09-01") });
  await service.capture({ eventName: "page_view", locale: "en", path: "/en?private=yes", referrer: "https://example.com/private/path", anonymousId: "abcdefghijklmnop" }, { ipAddress: "127.0.0.1", userAgent: "secret agent" });
  assert.equal(repo.captured[0].path, "/en");
  assert.equal(repo.captured[0].referrerHost, "example.com");
  assert.equal(repo.captured[0].anonymousIdHash.length, 64);
  assert.equal(repo.captured[0].ipAddress, undefined);
  assert.equal(repo.captured[0].userAgent, undefined);
});

test("report scopes prevent marketing and employees from inferring private data", async () => {
  const service = createReportingService(repository(), { secret: "test-secret" });
  const marketing = await service.summary({ id: "m", role: "marketing-manager" }, range);
  assert.equal(marketing.scope, "aggregate-marketing");
  assert.equal(marketing.inquiries.responded, undefined);
  assert.equal(marketing.followUps, undefined);
  assert.equal(marketing.deals[0].value, undefined);
  const employee = await service.summary({ id: "employee", role: "sales-employee" }, range);
  assert.equal(employee.scope, "own");
  assert.equal(employee.visitors, undefined);
  assert.equal(employee.inquiries.total, 2);
});

test("roles outside the reporting matrix are denied", async () => {
  const service = createReportingService(repository(), { secret: "test-secret" });
  await assert.rejects(() => service.summary({ role: "unknown" }, range), (error) => error.status === 403);
});
