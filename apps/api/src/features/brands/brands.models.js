import { DataTypes } from "sequelize";

export function initializeBrandModels(database, { User }) {
  const Brand = database.define(
    "Brand",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      name: { type: DataTypes.STRING(160), allowNull: false },
      industry: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
      websiteUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
        defaultValue: "",
        field: "website_url",
      },
      logoStorageKey: {
        type: DataTypes.STRING(260),
        allowNull: false,
        defaultValue: "",
        field: "logo_storage_key",
      },
      logoMimeType: {
        type: DataTypes.STRING(80),
        allowNull: false,
        defaultValue: "",
        field: "logo_mime_type",
      },
      logoByteSize: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "logo_byte_size",
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "sort_order",
      },
      isPublished: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: "is_published",
      },
      createdByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "created_by_user_id",
      },
      updatedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "updated_by_user_id",
      },
    },
    { tableName: "brands", underscored: true },
  );

  Brand.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });
  return { Brand };
}
