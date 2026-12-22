import { DataTypes } from "sequelize";

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "brands",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        name: { type: DataTypes.STRING(160), allowNull: false },
        industry: { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
        website_url: { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
        logo_storage_key: { type: DataTypes.STRING(260), allowNull: false, defaultValue: "" },
        logo_mime_type: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "" },
        logo_byte_size: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        is_published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        created_by_user_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        updated_by_user_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
        updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      },
      { transaction },
    );
    await queryInterface.addIndex(
      "brands",
      ["is_published", "sort_order", "created_at"],
      { name: "brands_public_order", transaction },
    );
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("brands", { transaction });
  });
}
