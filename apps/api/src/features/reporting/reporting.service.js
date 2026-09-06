import { createHash, randomUUID } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";

const REPORT_ROLES = new Set(["platform-admin", "marketing-manager", "sales-manager", "sales-employee"]);
const VISITOR_ROLES = new Set(["platform-admin", "marketing-manager", "sales-manager"]);
const SALES_DETAIL_ROLES = new Set(["platform-admin", "sales-manager", "sales-employee"]);
const RETENTION_DAYS = 395;

function hash(secret, value) {
  return createHash("sha256").update(`${secret}:${value}`).digest("hex");
}
function cleanPath(value) {
  const path = String(value || "/").split(/[?#]/)[0];
  return path.startsWith("/") ? path.slice(0, 500) : "/";
}
function referrerHost(value) {
  try { return value ? new URL(value).hostname.slice(0, 255) : null; } catch { return null; }
}
function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function createReportingService(repository, { secret, now = () => new Date() }) {
  let lastPrunedAt = 0;
  async function summary(actor, range) {
    if (!actor || !REPORT_ROLES.has(actor.role)) throw new ApiError(403, "FORBIDDEN", "Reporting access is not permitted.");
    const ownerId = actor.role === "sales-employee" ? actor.id : null;
    const [visitors, inquiries, sources, followUps, deals] = await Promise.all([
      VISITOR_ROLES.has(actor.role) ? repository.visitorSummary(range.from, range.toExclusive) : [],
      repository.inquirySummary(range.from, range.toExclusive, ownerId),
      repository.sourceSummary(range.from, range.toExclusive, ownerId),
      SALES_DETAIL_ROLES.has(actor.role) ? repository.followUpSummary(range.from, range.toExclusive, ownerId) : [],
      repository.dealSummary(range.from, range.toExclusive, ownerId),
    ]);
    const marketing = actor.role === "marketing-manager";
    const aggregateDeals = deals.reduce((items, item) => {
      const existing = items.find((value) => value.stage === item.stage);
      if (existing) existing.count += Number(item.count);
      else items.push({ stage: item.stage, count: Number(item.count) });
      return items;
    }, []);
    return {
      scope: ownerId ? "own" : marketing ? "aggregate-marketing" : actor.role === "sales-manager" ? "department" : "platform",
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
      ...(VISITOR_ROLES.has(actor.role) ? { visitors } : {}),
      inquiries: marketing ? { total: inquiries.total } : inquiries,
      sources,
      ...(marketing ? {} : { followUps }),
      deals: marketing ? aggregateDeals : deals,
    };
  }
  return {
    async capture(input, context = {}) {
      const timestamp = now();
      if (timestamp.getTime() - lastPrunedAt > 86400000) {
        lastPrunedAt = timestamp.getTime();
        await repository.pruneEvents(new Date(timestamp.getTime() - RETENTION_DAYS * 86400000));
      }
      await repository.createEvent({
        id: randomUUID(), eventName: input.eventName, locale: input.locale,
        path: cleanPath(input.path), referrerHost: referrerHost(input.referrer),
        utmSource: input.utmSource || null, utmMedium: input.utmMedium || null,
        utmCampaign: input.utmCampaign || null,
        anonymousIdHash: hash(secret, `${input.anonymousId}:${context.ipAddress || ""}`),
        occurredAt: timestamp,
      });
    },
    summary,
    async csv(actor, range) {
      const report = await summary(actor, range);
      const rows = [["section", "dimension", "count", "value", "currency"]];
      for (const item of report.visitors || []) rows.push(["visitors", item.eventName, item.count, item.uniqueVisitors, ""]);
      rows.push(["inquiries", "total", report.inquiries.total, "", ""]);
      if (report.inquiries.responded !== undefined) rows.push(["inquiries", "responded", report.inquiries.responded, report.inquiries.averageResponseHours, "hours"]);
      for (const item of report.sources) rows.push(["sources", item.source, item.count, "", ""]);
      for (const item of report.followUps || []) rows.push(["follow-ups", item.status, item.count, "", ""]);
      for (const item of report.deals) rows.push(["deals", item.stage, item.count, item.value ?? "", item.currency ?? ""]);
      return rows.map((row) => row.map(csvCell).join(",")).join("\n");
    },
  };
}
