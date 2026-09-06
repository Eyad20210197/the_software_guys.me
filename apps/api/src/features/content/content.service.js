import { randomUUID } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";

const CONTENT_ROLES = new Set(["platform-admin", "marketing-manager"]);

function assertCanManage(actor) {
  if (!actor || !CONTENT_ROLES.has(actor.role)) {
    throw new ApiError(403, "FORBIDDEN", "You do not have permission to manage marketing content.");
  }
}

function translationResponse(value) {
  return {
    label: value.label,
    title: value.title,
    accent: value.accent,
    summary: value.summary,
    body: value.body,
    ctaLabel: value.ctaLabel,
    items: value.items || [],
    seoTitle: value.seoTitle,
    seoDescription: value.seoDescription,
  };
}

function staffResponse(item) {
  return {
    id: item.id,
    kind: item.kind,
    key: item.key,
    placement: item.placement,
    sortOrder: item.sortOrder,
    iconKey: item.iconKey,
    href: item.href,
    publicationStatus: item.publicationStatus,
    publishedAt: item.publishedAt,
    translations: Object.fromEntries(item.translations.map((value) => [value.locale, translationResponse(value)])),
  };
}

function publicResponse(item) {
  const value = item.translations[0];
  return {
    id: item.id,
    kind: item.kind,
    key: item.key,
    placement: item.placement,
    sortOrder: item.sortOrder,
    iconKey: item.iconKey,
    href: item.href,
    publishedAt: item.publishedAt,
    ...translationResponse(value),
  };
}

function publicationProblems(item) {
  const translations = Object.fromEntries(item.translations.map((value) => [value.locale, value]));
  const issues = [];
  for (const locale of ["ar", "en"]) {
    if (!translations[locale]?.title?.trim()) issues.push(`translations.${locale}.title`);
    if (item.kind === "page") {
      if (!translations[locale]?.seoTitle?.trim()) issues.push(`translations.${locale}.seoTitle`);
      if (!translations[locale]?.seoDescription?.trim()) issues.push(`translations.${locale}.seoDescription`);
    }
  }
  return issues;
}

export function createContentService(repository, identityService) {
  async function loadManaged(actor, id, options = {}) {
    assertCanManage(actor);
    const item = await repository.findItemById(id, options);
    if (!item) throw new ApiError(404, "CONTENT_NOT_FOUND", "Content was not found.");
    return item;
  }

  return {
    async listStaff(actor) {
      assertCanManage(actor);
      return (await repository.listItems()).map(staffResponse);
    },
    async getHome(locale) {
      const grouped = { sections: {}, services: [], products: [], navigation: [], settings: {} };
      for (const item of await repository.listPublishedHome(locale)) {
        const value = publicResponse(item);
        if (item.kind === "section") grouped.sections[item.key] = value;
        else if (item.kind === "service") grouped.services.push(value);
        else if (item.kind === "product") grouped.products.push(value);
        else if (item.kind === "navigation") grouped.navigation.push(value);
        else if (item.kind === "setting") grouped.settings[item.key] = value;
      }
      return grouped;
    },
    async getPage(key, locale) {
      const item = await repository.findPublishedPage(key, locale);
      if (!item) throw new ApiError(404, "CONTENT_NOT_FOUND", "Content was not found.");
      return publicResponse(item);
    },
    async getIndex(locale) {
      return (await repository.listPublishedPages(locale)).map((item) => ({ key: item.key, publishedAt: item.publishedAt, updatedAt: item.updatedAt }));
    },
    async create(actor, input, context = {}) {
      assertCanManage(actor);
      if (await repository.findKey(input.kind, input.key)) throw new ApiError(409, "CONTENT_KEY_EXISTS", "That content key is already in use for this content type.");
      const id = randomUUID();
      await repository.transaction(async (transaction) => {
        await repository.createItem({
          id,
          kind: input.kind,
          key: input.key,
          placement: input.placement,
          sortOrder: input.sortOrder,
          iconKey: input.iconKey || null,
          href: input.href || null,
          publicationStatus: "draft",
          publishedAt: null,
          createdByUserId: actor.id,
          updatedByUserId: actor.id,
        }, { transaction });
        for (const locale of ["ar", "en"]) {
          await repository.createTranslation({ id: randomUUID(), contentItemId: id, locale, ...input.translations[locale] }, { transaction });
        }
        await identityService.recordAudit(actor, { action: "content.created", entityType: "content", entityId: id, metadata: { kind: input.kind, key: input.key } }, context, { transaction });
      });
      return staffResponse(await repository.findItemById(id));
    },
    async update(actor, id, input, context = {}) {
      await repository.transaction(async (transaction) => {
        const item = await loadManaged(actor, id, { transaction, lock: transaction.LOCK?.UPDATE });
        if (item.publicationStatus === "archived") throw new ApiError(409, "CONTENT_ARCHIVED", "Restore the content before editing it.");
        const keyOwner = await repository.findKey(input.kind, input.key, { transaction });
        if (keyOwner && keyOwner.id !== id) throw new ApiError(409, "CONTENT_KEY_EXISTS", "That content key is already in use for this content type.");
        await repository.updateItem(item, {
          kind: input.kind,
          key: input.key,
          placement: input.placement,
          sortOrder: input.sortOrder,
          iconKey: input.iconKey || null,
          href: input.href || null,
          updatedByUserId: actor.id,
        }, { transaction });
        for (const locale of ["ar", "en"]) {
          await repository.upsertTranslation(id, locale, { id: randomUUID(), ...input.translations[locale] }, { transaction });
        }
        await identityService.recordAudit(actor, { action: "content.updated", entityType: "content", entityId: id }, context, { transaction });
      });
      return staffResponse(await repository.findItemById(id));
    },
    async publish(actor, id, context = {}) {
      return repository.transaction(async (transaction) => {
        const item = await loadManaged(actor, id, { transaction, lock: transaction.LOCK?.UPDATE });
        const problems = publicationProblems(item);
        if (problems.length) {
          const error = new ApiError(422, "CONTENT_INCOMPLETE", "Complete both languages before publishing.");
          error.issues = problems.map((path) => ({ path, message: "Required for publication." }));
          throw error;
        }
        await repository.updateItem(item, { publicationStatus: "published", publishedAt: new Date(), updatedByUserId: actor.id }, { transaction });
        await identityService.recordAudit(actor, { action: "content.published", entityType: "content", entityId: id }, context, { transaction });
        return staffResponse(item);
      });
    },
    async changeLifecycle(actor, id, action, context = {}) {
      const states = { unpublish: "draft", archive: "archived", restore: "draft" };
      if (!states[action]) throw new ApiError(400, "INVALID_ACTION", "Invalid content action.");
      return repository.transaction(async (transaction) => {
        const item = await loadManaged(actor, id, { transaction, lock: transaction.LOCK?.UPDATE });
        await repository.updateItem(item, { publicationStatus: states[action], publishedAt: states[action] === "published" ? item.publishedAt : null, updatedByUserId: actor.id }, { transaction });
        await identityService.recordAudit(actor, { action: `content.${action === "unpublish" ? "unpublished" : action + "d"}`, entityType: "content", entityId: id }, context, { transaction });
        return staffResponse(item);
      });
    },
  };
}
