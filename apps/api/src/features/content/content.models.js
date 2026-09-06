import { DataTypes } from "sequelize";

export function initializeContentModels(database, { User }) {
  const ContentItem = database.define(
    "ContentItem",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      kind: { type: DataTypes.STRING(24), allowNull: false },
      key: { type: DataTypes.STRING(120), allowNull: false },
      placement: { type: DataTypes.STRING(80), allowNull: false },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, field: "sort_order" },
      iconKey: { type: DataTypes.STRING(40), allowNull: true, field: "icon_key" },
      href: { type: DataTypes.STRING(300), allowNull: true },
      publicationStatus: { type: DataTypes.STRING(20), allowNull: false, field: "publication_status" },
      publishedAt: { type: DataTypes.DATE, allowNull: true, field: "published_at" },
      createdByUserId: { type: DataTypes.UUID, allowNull: true, field: "created_by_user_id" },
      updatedByUserId: { type: DataTypes.UUID, allowNull: true, field: "updated_by_user_id" },
    },
    { tableName: "content_items", underscored: true },
  );
  const ContentTranslation = database.define(
    "ContentTranslation",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      contentItemId: { type: DataTypes.UUID, allowNull: false, field: "content_item_id" },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      label: { type: DataTypes.STRING(160), allowNull: false },
      title: { type: DataTypes.STRING(240), allowNull: false },
      accent: { type: DataTypes.STRING(240), allowNull: false },
      summary: { type: DataTypes.TEXT, allowNull: false },
      body: { type: DataTypes.TEXT, allowNull: false },
      ctaLabel: { type: DataTypes.STRING(160), allowNull: false, field: "cta_label" },
      items: { type: DataTypes.JSONB, allowNull: false },
      seoTitle: { type: DataTypes.STRING(70), allowNull: false, field: "seo_title" },
      seoDescription: { type: DataTypes.STRING(170), allowNull: false, field: "seo_description" },
    },
    { tableName: "content_translations", underscored: true },
  );

  ContentItem.hasMany(ContentTranslation, { foreignKey: "contentItemId", as: "translations" });
  ContentTranslation.belongsTo(ContentItem, { foreignKey: "contentItemId", as: "item" });
  ContentItem.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });
  ContentItem.belongsTo(User, { foreignKey: "updatedByUserId", as: "updatedBy" });
  return { ContentItem, ContentTranslation };
}

