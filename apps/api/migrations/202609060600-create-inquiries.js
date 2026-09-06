import { DataTypes } from "sequelize";

const definitionId = "30000000-0000-4000-8000-000000000001";
const definition = {
  steps: [
    {
      id: "project",
      fields: [
        {
          id: "projectType",
          type: "choice",
          required: true,
          label: {
            en: "What would you like to build?",
            ar: "ما الذي تريد بناءه؟",
          },
          options: [
            ["website", "Website", "موقع إلكتروني"],
            ["web-app", "Web application", "تطبيق ويب"],
            ["mobile-app", "Mobile application", "تطبيق موبايل"],
            ["ecommerce", "E-commerce", "متجر إلكتروني"],
            ["automation", "Business automation", "أتمتة أعمال"],
            ["other", "Something else", "شيء آخر"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "otherProjectType",
          type: "text",
          required: true,
          showWhen: { field: "projectType", equals: "other" },
          label: { en: "Describe the project type", ar: "صِف نوع المشروع" },
        },
      ],
    },
    {
      id: "needs",
      fields: [
        {
          id: "summary",
          type: "textarea",
          required: true,
          maxLength: 3000,
          label: {
            en: "Tell us what the system should accomplish",
            ar: "احكِ لنا ماذا يجب أن يحقق النظام",
          },
        },
        {
          id: "projectStage",
          type: "choice",
          required: true,
          label: { en: "Where are you today?", ar: "في أي مرحلة أنت الآن؟" },
          options: [
            ["idea", "I have an idea", "لدي فكرة"],
            ["existing", "I have an existing system", "لدي نظام قائم"],
            [
              "rebuild",
              "I need to replace an old system",
              "أحتاج إلى استبدال نظام قديم",
            ],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
      ],
    },
    {
      id: "scope",
      fields: [
        {
          id: "budgetRange",
          type: "choice",
          required: false,
          label: {
            en: "Budget range (optional)",
            ar: "الميزانية المتوقعة (اختياري)",
          },
          options: [
            ["under-50k", "Under EGP 50,000", "أقل من 50,000 جنيه"],
            ["50k-100k", "EGP 50,000–100,000", "50,000–100,000 جنيه"],
            ["100k-250k", "EGP 100,000–250,000", "100,000–250,000 جنيه"],
            ["250k-plus", "EGP 250,000+", "250,000 جنيه فأكثر"],
            ["undecided", "Not decided yet", "لم أحدد بعد"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "timeline",
          type: "choice",
          required: true,
          label: {
            en: "When would you like to start?",
            ar: "متى تريد أن تبدأ؟",
          },
          options: [
            ["asap", "As soon as possible", "في أقرب وقت"],
            ["one-three-months", "Within 1–3 months", "خلال 1–3 أشهر"],
            ["three-six-months", "Within 3–6 months", "خلال 3–6 أشهر"],
            ["exploring", "I am exploring options", "ما زلت أستكشف الخيارات"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
      ],
    },
    {
      id: "contact",
      fields: [
        {
          id: "contactName",
          type: "text",
          required: true,
          maxLength: 120,
          label: { en: "Your name", ar: "الاسم" },
        },
        {
          id: "email",
          type: "email",
          required: true,
          maxLength: 320,
          label: { en: "Work email", ar: "البريد الإلكتروني" },
        },
        {
          id: "phone",
          type: "tel",
          required: false,
          maxLength: 40,
          label: { en: "Phone (optional)", ar: "الهاتف (اختياري)" },
        },
        {
          id: "company",
          type: "text",
          required: false,
          maxLength: 160,
          label: { en: "Company (optional)", ar: "الشركة (اختياري)" },
        },
        {
          id: "preferredContact",
          type: "choice",
          required: true,
          label: {
            en: "How should we contact you?",
            ar: "كيف تفضل أن نتواصل معك؟",
          },
          options: [
            ["email", "Email", "البريد الإلكتروني"],
            ["phone", "Phone", "الهاتف"],
            ["whatsapp", "WhatsApp", "واتساب"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "consent",
          type: "checkbox",
          required: true,
          label: {
            en: "I agree to be contacted about this request.",
            ar: "أوافق على التواصل معي بخصوص هذا الطلب.",
          },
        },
        {
          id: "marketingConsent",
          type: "checkbox",
          required: false,
          label: {
            en: "Send me occasional product updates.",
            ar: "أرسلوا لي تحديثات المنتجات من وقت لآخر.",
          },
        },
        {
          id: "website",
          type: "honeypot",
          required: false,
          label: { en: "Website", ar: "الموقع" },
        },
      ],
    },
  ],
};

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "inquiry_wizard_definitions",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        version: { type: DataTypes.INTEGER, allowNull: false, unique: true },
        status: { type: DataTypes.STRING(20), allowNull: false },
        definition: { type: DataTypes.JSONB, allowNull: false },
        published_at: { type: DataTypes.DATE, allowNull: false },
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
    await queryInterface.addConstraint("inquiry_wizard_definitions", {
      fields: ["status"],
      type: "check",
      name: "inquiry_wizard_status_check",
      where: { status: ["active", "retired"] },
      transaction,
    });
    await queryInterface.bulkInsert(
      "inquiry_wizard_definitions",
      [
        {
          id: definitionId,
          version: 1,
          status: "active",
          definition: JSON.stringify(definition),
          published_at: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      { transaction },
    );

    await queryInterface.createTable(
      "inquiry_drafts",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        resume_token_hash: {
          type: DataTypes.STRING(64),
          allowNull: false,
          unique: true,
        },
        wizard_version: { type: DataTypes.INTEGER, allowNull: false },
        locale: { type: DataTypes.STRING(2), allowNull: false },
        answers: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
        project_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "projects", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        source_path: { type: DataTypes.STRING(500), allowNull: true },
        referrer: { type: DataTypes.STRING(1000), allowNull: true },
        utm_source: { type: DataTypes.STRING(200), allowNull: true },
        utm_medium: { type: DataTypes.STRING(200), allowNull: true },
        utm_campaign: { type: DataTypes.STRING(200), allowNull: true },
        utm_content: { type: DataTypes.STRING(200), allowNull: true },
        utm_term: { type: DataTypes.STRING(200), allowNull: true },
        ip_hash: { type: DataTypes.STRING(64), allowNull: false },
        user_agent: { type: DataTypes.STRING(500), allowNull: true },
        started_at: { type: DataTypes.DATE, allowNull: false },
        last_saved_at: { type: DataTypes.DATE, allowNull: false },
        expires_at: { type: DataTypes.DATE, allowNull: false },
        submitted_at: { type: DataTypes.DATE, allowNull: true },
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
    await queryInterface.addConstraint("inquiry_drafts", {
      fields: ["locale"],
      type: "check",
      name: "inquiry_drafts_locale_check",
      where: { locale: ["ar", "en"] },
      transaction,
    });
    await queryInterface.addIndex("inquiry_drafts", ["ip_hash", "created_at"], {
      name: "inquiry_drafts_ip_created",
      transaction,
    });
    await queryInterface.addIndex("inquiry_drafts", ["expires_at"], {
      name: "inquiry_drafts_expires",
      transaction,
    });

    await queryInterface.createTable(
      "inquiries",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        draft_id: {
          type: DataTypes.UUID,
          allowNull: false,
          unique: true,
          references: { model: "inquiry_drafts", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        wizard_version: { type: DataTypes.INTEGER, allowNull: false },
        locale: { type: DataTypes.STRING(2), allowNull: false },
        project_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "projects", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        customer_id: { type: DataTypes.UUID, allowNull: true },
        contact_name: { type: DataTypes.STRING(120), allowNull: false },
        email: { type: DataTypes.STRING(320), allowNull: false },
        phone: { type: DataTypes.STRING(40), allowNull: true },
        company: { type: DataTypes.STRING(160), allowNull: true },
        project_type: { type: DataTypes.STRING(80), allowNull: false },
        summary: { type: DataTypes.TEXT, allowNull: false },
        budget_range: { type: DataTypes.STRING(40), allowNull: true },
        timeline: { type: DataTypes.STRING(40), allowNull: false },
        preferred_contact: { type: DataTypes.STRING(20), allowNull: false },
        consent: { type: DataTypes.BOOLEAN, allowNull: false },
        marketing_consent: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        answers: { type: DataTypes.JSONB, allowNull: false },
        source_path: { type: DataTypes.STRING(500), allowNull: true },
        referrer: { type: DataTypes.STRING(1000), allowNull: true },
        utm_source: { type: DataTypes.STRING(200), allowNull: true },
        utm_medium: { type: DataTypes.STRING(200), allowNull: true },
        utm_campaign: { type: DataTypes.STRING(200), allowNull: true },
        utm_content: { type: DataTypes.STRING(200), allowNull: true },
        utm_term: { type: DataTypes.STRING(200), allowNull: true },
        duplicate_of_inquiry_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "inquiries", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        duplicate_score: {
          type: DataTypes.DECIMAL(4, 3),
          allowNull: false,
          defaultValue: 0,
        },
        spam_signals: {
          type: DataTypes.JSONB,
          allowNull: false,
          defaultValue: [],
        },
        review_status: {
          type: DataTypes.STRING(30),
          allowNull: false,
          defaultValue: "new",
        },
        submitted_at: { type: DataTypes.DATE, allowNull: false },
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
    await queryInterface.addConstraint("inquiries", {
      fields: ["review_status"],
      type: "check",
      name: "inquiries_review_status_check",
      where: {
        review_status: [
          "new",
          "suspected-duplicate",
          "spam-review",
          "reviewed",
        ],
      },
      transaction,
    });
    await queryInterface.addIndex("inquiries", ["submitted_at"], {
      name: "inquiries_submitted_at",
      transaction,
    });
    await queryInterface.addIndex("inquiries", ["email", "submitted_at"], {
      name: "inquiries_email_submitted",
      transaction,
    });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("inquiries", { transaction });
    await queryInterface.dropTable("inquiry_drafts", { transaction });
    await queryInterface.dropTable("inquiry_wizard_definitions", {
      transaction,
    });
  });
}
