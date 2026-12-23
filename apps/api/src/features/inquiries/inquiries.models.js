import { DataTypes } from "sequelize";

export function initializeInquiryModels(database, { Project }) {
  const WizardDefinition = database.define(
    "InquiryWizardDefinition",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      version: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(20), allowNull: false },
      definition: { type: DataTypes.JSONB, allowNull: false },
      publishedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "published_at",
      },
    },
    { tableName: "inquiry_wizard_definitions", underscored: true },
  );
  const InquiryDraft = database.define(
    "InquiryDraft",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      resumeTokenHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
        field: "resume_token_hash",
      },
      wizardVersion: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "wizard_version",
      },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      answers: { type: DataTypes.JSONB, allowNull: false },
      projectId: { type: DataTypes.UUID, allowNull: true, field: "project_id" },
      sourcePath: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "source_path",
      },
      referrer: { type: DataTypes.STRING(1000), allowNull: true },
      utmSource: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_source",
      },
      utmMedium: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_medium",
      },
      utmCampaign: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_campaign",
      },
      utmContent: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_content",
      },
      utmTerm: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_term",
      },
      ipHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
        field: "ip_hash",
      },
      userAgent: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "user_agent",
      },
      startedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "started_at",
      },
      lastSavedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "last_saved_at",
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "expires_at",
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "submitted_at",
      },
    },
    { tableName: "inquiry_drafts", underscored: true },
  );
  const Inquiry = database.define(
    "Inquiry",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      draftId: { type: DataTypes.UUID, allowNull: true, field: "draft_id" },
      wizardVersion: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "wizard_version",
      },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      projectId: { type: DataTypes.UUID, allowNull: true, field: "project_id" },
      customerId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "customer_id",
      },
      ownerId: { type: DataTypes.UUID, allowNull: true, field: "owner_id" },
      createdByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "created_by_user_id",
      },
      recordType: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "lead",
        field: "record_type",
      },
      entrySource: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "website",
        field: "entry_source",
      },
      salesStatus: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "unassigned",
        field: "sales_status",
      },
      firstRespondedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "first_responded_at",
      },
      contactName: {
        type: DataTypes.STRING(120),
        allowNull: false,
        field: "contact_name",
      },
      email: { type: DataTypes.STRING(320), allowNull: true },
      phone: { type: DataTypes.STRING(40), allowNull: true },
      phoneNormalized: {
        type: DataTypes.STRING(40),
        allowNull: true,
        field: "phone_normalized",
      },
      company: { type: DataTypes.STRING(160), allowNull: true },
      projectType: {
        type: DataTypes.STRING(80),
        allowNull: true,
        field: "project_type",
      },
      summary: { type: DataTypes.TEXT, allowNull: true },
      budgetRange: {
        type: DataTypes.STRING(40),
        allowNull: true,
        field: "budget_range",
      },
      timeline: { type: DataTypes.STRING(40), allowNull: true },
      preferredContact: {
        type: DataTypes.STRING(20),
        allowNull: true,
        field: "preferred_contact",
      },
      consent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      marketingConsent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: "marketing_consent",
      },
      answers: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      sourcePath: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "source_path",
      },
      referrer: { type: DataTypes.STRING(1000), allowNull: true },
      utmSource: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_source",
      },
      utmMedium: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_medium",
      },
      utmCampaign: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_campaign",
      },
      utmContent: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_content",
      },
      utmTerm: {
        type: DataTypes.STRING(200),
        allowNull: true,
        field: "utm_term",
      },
      duplicateOfInquiryId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "duplicate_of_inquiry_id",
      },
      duplicateScore: {
        type: DataTypes.DECIMAL(4, 3),
        allowNull: false,
        field: "duplicate_score",
      },
      spamSignals: {
        type: DataTypes.JSONB,
        allowNull: false,
        field: "spam_signals",
      },
      reviewStatus: {
        type: DataTypes.STRING(30),
        allowNull: false,
        field: "review_status",
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "submitted_at",
      },
      archivedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "archived_at",
      },
    },
    { tableName: "inquiries", underscored: true },
  );
  InquiryDraft.belongsTo(Project, { foreignKey: "projectId", as: "project" });
  Inquiry.belongsTo(InquiryDraft, { foreignKey: "draftId", as: "draft" });
  Inquiry.belongsTo(Project, { foreignKey: "projectId", as: "project" });
  Inquiry.belongsTo(Inquiry, {
    foreignKey: "duplicateOfInquiryId",
    as: "duplicateOf",
  });
  return { WizardDefinition, InquiryDraft, Inquiry };
}
