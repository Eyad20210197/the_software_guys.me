import { Op } from "sequelize";

export function createContentRepository(database, { ContentItem, ContentTranslation }) {
  const translations = { model: ContentTranslation, as: "translations" };
  return {
    transaction: (callback) => database.transaction(callback),
    createItem: (values, options = {}) => ContentItem.create(values, options),
    createTranslation: (values, options = {}) => ContentTranslation.create(values, options),
    listItems: () => ContentItem.findAll({ include: [translations], order: [["kind", "ASC"], ["sortOrder", "ASC"], ["createdAt", "ASC"]] }),
    findItemById(id, options = {}) {
      const query = { include: [translations], ...options };
      if (options.lock) query.lock = { level: options.lock, of: ContentItem };
      return ContentItem.findByPk(id, query);
    },
    async findKey(kind, key, options = {}) {
      return ContentItem.findOne({ where: { kind, key }, ...options });
    },
    listPublishedHome(locale) {
      return ContentItem.findAll({
        where: { publicationStatus: "published", placement: { [Op.in]: ["home", "global"] } },
        include: [{ ...translations, where: { locale }, required: true }],
        order: [["sortOrder", "ASC"], ["createdAt", "ASC"]],
      });
    },
    findPublishedPage(key, locale) {
      return ContentItem.findOne({
        where: { key, kind: "page", publicationStatus: "published" },
        include: [{ ...translations, where: { locale }, required: true }],
      });
    },
    listPublishedPages(locale) {
      return ContentItem.findAll({
        attributes: ["key", "publishedAt", "updatedAt"],
        where: { kind: "page", publicationStatus: "published" },
        include: [{ ...translations, where: { locale }, required: true, attributes: [] }],
        order: [["key", "ASC"]],
      });
    },
    updateItem: (item, values, options = {}) => item.update(values, options),
    async upsertTranslation(contentItemId, locale, values, options = {}) {
      const existing = await ContentTranslation.findOne({ where: { contentItemId, locale }, ...options });
      return existing
        ? existing.update(values, options)
        : ContentTranslation.create({ id: values.id, contentItemId, locale, ...values }, options);
    },
  };
}
