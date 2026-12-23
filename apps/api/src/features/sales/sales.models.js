import { DataTypes } from "sequelize";

export function initializeSalesModels(database, { User, Inquiry }) {
  const Customer = database.define(
    "Customer",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(320), allowNull: true },
      phone: { type: DataTypes.STRING(40), allowNull: true },
      phoneNormalized: {
        type: DataTypes.STRING(40),
        allowNull: true,
        field: "phone_normalized",
      },
      company: { type: DataTypes.STRING(160), allowNull: true },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      ownerId: { type: DataTypes.UUID, allowNull: false, field: "owner_id" },
      createdFromInquiryId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "created_from_inquiry_id",
      },
      archivedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "archived_at",
      },
    },
    { tableName: "customers", underscored: true },
  );
  const InquiryAssignment = database.define(
    "InquiryAssignment",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      inquiryId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "inquiry_id",
      },
      previousAssigneeId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "previous_assignee_id",
      },
      assigneeId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "assignee_id",
      },
      assignedByUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "assigned_by_user_id",
      },
    },
    { tableName: "inquiry_assignments", underscored: true },
  );
  const InquiryNote = database.define(
    "InquiryNote",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      inquiryId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "inquiry_id",
      },
      authorUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "author_user_id",
      },
      body: { type: DataTypes.TEXT, allowNull: false },
    },
    { tableName: "inquiry_notes", underscored: true },
  );
  const Deal = database.define(
    "Deal",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      inquiryId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "inquiry_id",
      },
      customerId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "customer_id",
      },
      ownerId: { type: DataTypes.UUID, allowNull: false, field: "owner_id" },
      title: { type: DataTypes.STRING(180), allowNull: false },
      valueAmount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
        field: "value_amount",
      },
      currency: { type: DataTypes.STRING(3), allowNull: false },
      stage: { type: DataTypes.STRING(30), allowNull: false },
      lostReason: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "lost_reason",
      },
      archivedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "archived_at",
      },
    },
    { tableName: "deals", underscored: true },
  );
  const DealStageHistory = database.define(
    "DealStageHistory",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      dealId: { type: DataTypes.UUID, allowNull: false, field: "deal_id" },
      fromStage: {
        type: DataTypes.STRING(30),
        allowNull: true,
        field: "from_stage",
      },
      toStage: {
        type: DataTypes.STRING(30),
        allowNull: false,
        field: "to_stage",
      },
      changedByUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "changed_by_user_id",
      },
    },
    { tableName: "deal_stage_history", underscored: true },
  );
  const FollowUp = database.define(
    "FollowUp",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      inquiryId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "inquiry_id",
      },
      customerId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "customer_id",
      },
      dealId: { type: DataTypes.UUID, allowNull: true, field: "deal_id" },
      ownerId: { type: DataTypes.UUID, allowNull: false, field: "owner_id" },
      kind: { type: DataTypes.STRING(30), allowNull: false },
      notes: { type: DataTypes.STRING(1000), allowNull: true },
      dueAt: { type: DataTypes.DATE, allowNull: false, field: "due_at" },
      status: { type: DataTypes.STRING(20), allowNull: false },
      completedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "completed_at",
      },
      reminderSentAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "reminder_sent_at",
      },
    },
    { tableName: "follow_ups", underscored: true },
  );

  Inquiry.belongsTo(User, { foreignKey: "ownerId", as: "owner" });
  Inquiry.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });
  Inquiry.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
  Customer.belongsTo(User, { foreignKey: "ownerId", as: "owner" });
  InquiryAssignment.belongsTo(User, {
    foreignKey: "assigneeId",
    as: "assignee",
  });
  InquiryAssignment.belongsTo(User, {
    foreignKey: "previousAssigneeId",
    as: "previousAssignee",
  });
  InquiryAssignment.belongsTo(User, {
    foreignKey: "assignedByUserId",
    as: "assignedBy",
  });
  Inquiry.hasMany(InquiryAssignment, {
    foreignKey: "inquiryId",
    as: "assignments",
  });
  InquiryNote.belongsTo(User, { foreignKey: "authorUserId", as: "author" });
  Inquiry.hasMany(InquiryNote, { foreignKey: "inquiryId", as: "notes" });
  Deal.belongsTo(User, { foreignKey: "ownerId", as: "owner" });
  Deal.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
  Inquiry.hasOne(Deal, { foreignKey: "inquiryId", as: "deal" });
  DealStageHistory.belongsTo(User, {
    foreignKey: "changedByUserId",
    as: "changedBy",
  });
  Deal.hasMany(DealStageHistory, { foreignKey: "dealId", as: "stageHistory" });
  FollowUp.belongsTo(User, { foreignKey: "ownerId", as: "owner" });
  FollowUp.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
  FollowUp.belongsTo(Deal, { foreignKey: "dealId", as: "deal" });
  Inquiry.hasMany(FollowUp, { foreignKey: "inquiryId", as: "followUps" });
  return {
    Customer,
    InquiryAssignment,
    InquiryNote,
    Deal,
    DealStageHistory,
    FollowUp,
  };
}
