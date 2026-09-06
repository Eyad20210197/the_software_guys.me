import test from "node:test";
import assert from "node:assert/strict";
import { createContentService } from "./content.service.js";

function record(values) {
  return { ...values, async update(changes) { Object.assign(this, changes); return this; } };
}
function translation(locale, overrides = {}) {
  return record({ locale, label: "", title: "Title", accent: "", summary: "Summary", body: "", ctaLabel: "", items: [], seoTitle: "SEO", seoDescription: "Description", ...overrides });
}
function item(overrides = {}) {
  return record({ id: "51000000-0000-4000-8000-000000000099", kind: "section", key: "sample", placement: "home", sortOrder: 10, iconKey: null, href: null, publicationStatus: "draft", publishedAt: null, translations: [translation("ar"), translation("en")], ...overrides });
}
function repositoryFor(value) {
  return {
    async transaction(callback) { return callback({ LOCK: { UPDATE: "UPDATE" } }); },
    async listItems() { return [value]; },
    async findItemById(id) { return id === value.id ? value : null; },
    async updateItem(target, changes) { return target.update(changes); },
    async listPublishedHome(locale) { return value.publicationStatus === "published" ? [{ ...value, translations: value.translations.filter((entry) => entry.locale === locale) }] : []; },
    async findPublishedPage(key, locale) { return value.kind === "page" && value.key === key && value.publicationStatus === "published" ? { ...value, translations: value.translations.filter((entry) => entry.locale === locale) } : null; },
    async listPublishedPages() { return value.kind === "page" && value.publicationStatus === "published" ? [value] : []; },
  };
}

const admin = { id: "admin", role: "platform-admin" };
const identity = { events: [], async recordAudit(actor, event) { this.events.push({ actor, event }); } };

test("content management is limited to administrators and marketing managers", async () => {
  const service = createContentService(repositoryFor(item()), identity);
  assert.equal((await service.listStaff(admin)).length, 1);
  assert.equal((await service.listStaff({ id: "marketer", role: "marketing-manager" })).length, 1);
  for (const role of ["sales-manager", "sales-employee"]) {
    await assert.rejects(() => service.listStaff({ id: role, role }), (error) => error.code === "FORBIDDEN");
  }
});

test("draft and archived records never appear in public homepage content", async () => {
  const value = item();
  const service = createContentService(repositoryFor(value), identity);
  assert.deepEqual((await service.getHome("en")).sections, {});
  value.publicationStatus = "archived";
  assert.deepEqual((await service.getHome("en")).sections, {});
  value.publicationStatus = "published";
  assert.equal((await service.getHome("en")).sections.sample.title, "Title");
});

test("page publication requires bilingual titles and SEO fields", async () => {
  const value = item({ kind: "page", translations: [translation("ar"), translation("en", { seoDescription: "" })] });
  const service = createContentService(repositoryFor(value), identity);
  await assert.rejects(() => service.publish(admin, value.id), (error) => {
    assert.equal(error.code, "CONTENT_INCOMPLETE");
    assert.deepEqual(error.issues.map((issue) => issue.path), ["translations.en.seoDescription"]);
    return true;
  });
  value.translations[1].seoDescription = "Complete";
  const published = await service.publish(admin, value.id);
  assert.equal(published.publicationStatus, "published");
});

test("public responses expose only the requested locale", async () => {
  const value = item({ publicationStatus: "published", translations: [translation("ar", { title: "العنوان" }), translation("en", { title: "English" })] });
  const service = createContentService(repositoryFor(value), identity);
  const response = await service.getHome("ar");
  assert.equal(response.sections.sample.title, "العنوان");
  assert.equal(response.sections.sample.translations, undefined);
});
