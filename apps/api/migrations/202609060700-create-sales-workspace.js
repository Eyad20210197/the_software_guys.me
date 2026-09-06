import { DataTypes } from "sequelize";

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "customers",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        name: { type: DataTypes.STRING(120), allowNull: false },
        email: { type: DataTypes.STRING(320), allowNull: false },
        phone: { type: DataTypes.STRING(40), allowNull: true },
        company: { type: DataTypes.STRING(160), allowNull: true },
        locale: { type: DataTypes.STRING(2), allowNull: false },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        created_from_inquiry_id: { type: DataTypes.UUID, allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addConstraint("customers", {
      fields: ["locale"],
      type: "check",
      name: "customers_locale_check",
      where: { locale: ["ar", "en"] },
      transaction,
    });
    await queryInterface.addIndex(
      "customers",
      ["owner_id", "archived_at", "created_at"],
      { name: "customers_owner_lifecycle_created", transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE UNIQUE INDEX customers_email_active_unique ON customers (lower(email)) WHERE archived_at IS NULL;",
      { transaction },
    );

    await queryInterface.addColumn(
      "inquiries",
      "owner_id",
      {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      { transaction },
    );
    await queryInterface.addColumn(
      "inquiries",
      "sales_status",
      {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "unassigned",
      },
      { transaction },
    );
    await queryInterface.addColumn(
      "inquiries",
      "first_responded_at",
      { type: DataTypes.DATE, allowNull: true },
      { transaction },
    );
    await queryInterface.addConstraint("inquiries", {
      fields: ["sales_status"],
      type: "check",
      name: "inquiries_sales_status_check",
      where: {
        sales_status: ["unassigned", "assigned", "qualified", "closed"],
      },
      transaction,
    });
    await queryInterface.addConstraint("inquiries", {
      fields: ["customer_id"],
      type: "foreign key",
      name: "inquiries_customer_id_fk",
      references: { table: "customers", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
      transaction,
    });
    await queryInterface.addConstraint("customers", {
      fields: ["created_from_inquiry_id"],
      type: "foreign key",
      name: "customers_created_from_inquiry_fk",
      references: { table: "inquiries", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
      transaction,
    });
    await queryInterface.addIndex(
      "inquiries",
      ["owner_id", "archived_at", "submitted_at"],
      { name: "inquiries_owner_lifecycle_submitted", transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX inquiries_active_owner_submitted ON inquiries (owner_id, submitted_at DESC) WHERE archived_at IS NULL;",
      { transaction },
    );
    await queryInterface.addIndex(
      "inquiries",
      ["sales_status", "archived_at", "submitted_at"],
      { name: "inquiries_sales_status_lifecycle_submitted", transaction },
    );

    await queryInterface.createTable(
      "inquiry_assignments",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        inquiry_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "inquiries", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        previous_assignee_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        assignee_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        assigned_by_user_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addIndex(
      "inquiry_assignments",
      ["inquiry_id", "created_at"],
      { name: "inquiry_assignments_inquiry_created", transaction },
    );

    await queryInterface.createTable(
      "inquiry_notes",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        inquiry_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "inquiries", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        author_user_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        body: { type: DataTypes.TEXT, allowNull: false },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addIndex(
      "inquiry_notes",
      ["inquiry_id", "created_at"],
      { name: "inquiry_notes_inquiry_created", transaction },
    );

    await queryInterface.createTable(
      "deals",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        inquiry_id: {
          type: DataTypes.UUID,
          allowNull: false,
          unique: true,
          references: { model: "inquiries", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        customer_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "customers", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        title: { type: DataTypes.STRING(180), allowNull: false },
        value_amount: { type: DataTypes.DECIMAL(14, 2), allowNull: true },
        currency: {
          type: DataTypes.STRING(3),
          allowNull: false,
          defaultValue: "EGP",
        },
        stage: {
          type: DataTypes.STRING(30),
          allowNull: false,
          defaultValue: "discovery",
        },
        lost_reason: { type: DataTypes.STRING(500), allowNull: true },
        archived_at: { type: DataTypes.DATE, allowNull: true },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addConstraint("deals", {
      fields: ["stage"],
      type: "check",
      name: "deals_stage_check",
      where: { stage: ["discovery", "proposal", "negotiation", "won", "lost"] },
      transaction,
    });
    await queryInterface.addConstraint("deals", {
      fields: ["currency"],
      type: "check",
      name: "deals_currency_check",
      where: { currency: ["EGP", "USD", "EUR"] },
      transaction,
    });
    await queryInterface.addIndex(
      "deals",
      ["owner_id", "archived_at", "stage"],
      { name: "deals_owner_lifecycle_stage", transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX deals_active_owner_stage ON deals (owner_id, stage) WHERE archived_at IS NULL;",
      { transaction },
    );
    await queryInterface.addIndex(
      "deals",
      ["stage", "archived_at", "created_at"],
      { name: "deals_stage_lifecycle_created", transaction },
    );

    await queryInterface.createTable(
      "deal_stage_history",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        deal_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "deals", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        from_stage: { type: DataTypes.STRING(30), allowNull: true },
        to_stage: { type: DataTypes.STRING(30), allowNull: false },
        changed_by_user_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addIndex(
      "deal_stage_history",
      ["deal_id", "created_at"],
      { name: "deal_stage_history_deal_created", transaction },
    );

    await queryInterface.createTable(
      "follow_ups",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        inquiry_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "inquiries", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        customer_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "customers", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        deal_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "deals", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        kind: { type: DataTypes.STRING(30), allowNull: false },
        notes: { type: DataTypes.STRING(1000), allowNull: true },
        due_at: { type: DataTypes.DATE, allowNull: false },
        status: {
          type: DataTypes.STRING(20),
          allowNull: false,
          defaultValue: "pending",
        },
        completed_at: { type: DataTypes.DATE, allowNull: true },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addConstraint("follow_ups", {
      fields: ["kind"],
      type: "check",
      name: "follow_ups_kind_check",
      where: { kind: ["email", "call", "whatsapp", "meeting", "other"] },
      transaction,
    });
    await queryInterface.addConstraint("follow_ups", {
      fields: ["status"],
      type: "check",
      name: "follow_ups_status_check",
      where: { status: ["pending", "completed", "cancelled"] },
      transaction,
    });
    await queryInterface.addIndex(
      "follow_ups",
      ["owner_id", "status", "due_at"],
      { name: "follow_ups_owner_status_due", transaction },
    );
    await queryInterface.addIndex("follow_ups", ["inquiry_id", "created_at"], {
      name: "follow_ups_inquiry_created",
      transaction,
    });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("follow_ups", { transaction });
    await queryInterface.dropTable("deal_stage_history", { transaction });
    await queryInterface.dropTable("deals", { transaction });
    await queryInterface.dropTable("inquiry_notes", { transaction });
    await queryInterface.dropTable("inquiry_assignments", { transaction });
    await queryInterface.removeConstraint(
      "customers",
      "customers_created_from_inquiry_fk",
      { transaction },
    );
    await queryInterface.removeConstraint(
      "inquiries",
      "inquiries_customer_id_fk",
      { transaction },
    );
    await queryInterface.sequelize.query(
      "UPDATE inquiries SET customer_id = NULL WHERE customer_id IS NOT NULL;",
      { transaction },
    );
    await queryInterface.removeIndex(
      "inquiries",
      "inquiries_sales_status_lifecycle_submitted",
      { transaction },
    );
    await queryInterface.removeIndex(
      "inquiries",
      "inquiries_owner_lifecycle_submitted",
      { transaction },
    );
    await queryInterface.removeConstraint(
      "inquiries",
      "inquiries_sales_status_check",
      { transaction },
    );
    await queryInterface.removeColumn("inquiries", "first_responded_at", {
      transaction,
    });
    await queryInterface.removeColumn("inquiries", "sales_status", {
      transaction,
    });
    await queryInterface.removeColumn("inquiries", "owner_id", { transaction });
    await queryInterface.dropTable("customers", { transaction });
  });
}
