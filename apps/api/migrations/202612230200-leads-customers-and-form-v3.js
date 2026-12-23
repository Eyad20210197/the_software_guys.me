import { DataTypes } from "sequelize";

const wizardV3Id = "30000000-0000-4000-8000-000000000003";

const wizardV3Definition = {
  steps: [
    {
      id: "project",
      fields: [
        {
          id: "projectType",
          type: "choice",
          required: true,
          label: {
            en: "What does your business need?",
            ar: "ما الذي يحتاجه عملك؟",
          },
          options: [
            ["website", "Company website or booking site", "موقع شركة أو حجوزات"],
            ["web-app", "Online platform or customer portal", "منصة إلكترونية أو بوابة عملاء"],
            ["mobile-app", "Mobile app (iOS & Android)", "تطبيق موبايل (iOS و Android)"],
            ["ecommerce", "Online store & ordering system", "متجر إلكتروني ونظام طلبات"],
            ["automation", "Internal operations & management system", "نظام إدارة وتشغيل داخلي للشركة"],
            ["other", "Custom system / something else", "نظام مخصص / احتياج آخر"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "otherProjectType",
          type: "text",
          required: true,
          showWhen: { field: "projectType", equals: "other" },
          label: {
            en: "What kind of system are you looking for?",
            ar: "صِف نوع النظام الذي تبحث عنه",
          },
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
            en: "What should this project solve or achieve for your business?",
            ar: "ما الذي تريد أن يحققه هذا المشروع لعملك؟",
          },
        },
        {
          id: "projectStage",
          type: "choice",
          required: true,
          label: { en: "Where are you right now?", ar: "في أي مرحلة أنت الآن؟" },
          options: [
            ["idea", "Starting from a new idea", "فكرة جديدة من البداية"],
            ["existing", "Improving or expanding an existing system", "تطوير نظام قائم حالياً"],
            ["rebuild", "Replacing spreadsheets or an outdated system", "استبدال شيتات أو نظام قديم"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "timeline",
          type: "choice",
          required: true,
          label: {
            en: "When are you looking to launch or start?",
            ar: "متى تخطط للبدء؟",
          },
          options: [
            ["asap", "Immediately", "في أقرب وقت"],
            ["one-three-months", "Within 1–3 months", "خلال 1–3 أشهر"],
            ["three-six-months", "Within 3–6 months", "خلال 3–6 أشهر"],
            ["exploring", "Comparing options for now", "أستكشف الخيارات حالياً"],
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
          label: { en: "Full name", ar: "الاسم الكامل" },
        },
        {
          id: "phone",
          type: "tel",
          required: true,
          maxLength: 40,
          label: {
            en: "Phone / WhatsApp number",
            ar: "رقم الهاتف / واتساب",
          },
        },
        {
          id: "email",
          type: "email",
          required: false,
          maxLength: 320,
          label: {
            en: "Email address (optional)",
            ar: "البريد الإلكتروني (اختياري)",
          },
        },
        {
          id: "company",
          type: "text",
          required: false,
          maxLength: 160,
          label: {
            en: "Company or brand name (optional)",
            ar: "اسم الشركة أو العلامة التجارية (اختياري)",
          },
        },
        {
          id: "preferredContact",
          type: "choice",
          required: true,
          label: {
            en: "Best way to reach you",
            ar: "الطريقة المفضلة للتواصل",
          },
          options: [
            ["whatsapp", "WhatsApp", "واتساب"],
            ["phone", "Phone call", "مكالمة هاتفية"],
            ["email", "Email", "البريد الإلكتروني"],
          ].map(([value, en, ar]) => ({ value, label: { en, ar } })),
        },
        {
          id: "consent",
          type: "checkbox",
          required: true,
          label: {
            en: "You may contact me regarding this project inquiry.",
            ar: "أوافق على التواصل معي بخصوص هذا الطلب.",
          },
        },
        {
          id: "marketingConsent",
          type: "checkbox",
          required: false,
          label: {
            en: "Keep me updated when The Software Guys launches new products.",
            ar: "أرسلوا لي تحديثات عند إطلاق منتجات جديدة من The Software Guys.",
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
    // 1. Publish v3 inquiry wizard definition (no budget, phone required, email optional)
    await queryInterface.sequelize.query(
      `UPDATE inquiry_wizard_definitions SET status = 'retired', updated_at = NOW() WHERE status = 'active'`,
      { transaction },
    );
    await queryInterface.bulkInsert(
      "inquiry_wizard_definitions",
      [
        {
          id: wizardV3Id,
          version: 3,
          status: "active",
          definition: JSON.stringify(wizardV3Definition),
          published_at: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      { transaction },
    );

    // 2. Relax NOT NULL constraints on inquiries for manual/bulk leads & optional email
    for (const column of [
      "draft_id",
      "wizard_version",
      "email",
      "project_type",
      "summary",
      "timeline",
      "preferred_contact",
    ]) {
      await queryInterface.sequelize.query(
        `ALTER TABLE inquiries ALTER COLUMN ${column} DROP NOT NULL;`,
        { transaction },
      );
    }

    // 3. Add lead/customer metadata and normalized phone columns on inquiries
    await queryInterface.addColumn(
      "inquiries",
      "record_type",
      {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "lead",
      },
      { transaction },
    );
    await queryInterface.addColumn(
      "inquiries",
      "entry_source",
      {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "website",
      },
      { transaction },
    );
    await queryInterface.addColumn(
      "inquiries",
      "created_by_user_id",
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
      "phone_normalized",
      {
        type: DataTypes.STRING(40),
        allowNull: true,
      },
      { transaction },
    );

    await queryInterface.addConstraint("inquiries", {
      fields: ["record_type"],
      type: "check",
      name: "inquiries_record_type_check",
      where: { record_type: ["lead", "customer"] },
      transaction,
    });
    await queryInterface.addConstraint("inquiries", {
      fields: ["entry_source"],
      type: "check",
      name: "inquiries_entry_source_check",
      where: { entry_source: ["website", "manual", "bulk-import"] },
      transaction,
    });

    const normalizePhoneSql = `
      CASE
        WHEN regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g') = ''
          THEN NULL
        WHEN left(trim(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')), 1) = '+'
          THEN left('+' || regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g'), 40)
        WHEN left(regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g'), 2) = '00'
          AND length(regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g')) > 8
          THEN left('+' || substring(regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g') from 3), 40)
        ELSE left(regexp_replace(translate(phone, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g'), 40)
      END
    `;

    await queryInterface.sequelize.query(
      `UPDATE inquiries SET phone_normalized = ${normalizePhoneSql} WHERE phone IS NOT NULL AND trim(phone) <> '';`,
      { transaction },
    );

    await queryInterface.addIndex(
      "inquiries",
      ["phone_normalized", "submitted_at"],
      { name: "inquiries_phone_normalized_submitted", transaction },
    );
    await queryInterface.addIndex(
      "inquiries",
      ["record_type", "archived_at", "submitted_at"],
      { name: "inquiries_record_type_lifecycle_submitted", transaction },
    );
    await queryInterface.addIndex(
      "inquiries",
      ["entry_source", "archived_at", "submitted_at"],
      { name: "inquiries_entry_source_lifecycle_submitted", transaction },
    );

    // 4. Make customers.email nullable and index normalized phone on customers
    await queryInterface.sequelize.query(
      "DROP INDEX IF EXISTS customers_email_active_unique;",
      { transaction },
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE customers ALTER COLUMN email DROP NOT NULL;",
      { transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE UNIQUE INDEX customers_email_active_unique ON customers (lower(email)) WHERE archived_at IS NULL AND email IS NOT NULL AND email <> '';",
      { transaction },
    );
    await queryInterface.addColumn(
      "customers",
      "phone_normalized",
      {
        type: DataTypes.STRING(40),
        allowNull: true,
      },
      { transaction },
    );
    await queryInterface.sequelize.query(
      `UPDATE customers SET phone_normalized = ${normalizePhoneSql} WHERE phone IS NOT NULL AND trim(phone) <> '';`,
      { transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX customers_phone_normalized_active ON customers (phone_normalized) WHERE archived_at IS NULL AND phone_normalized IS NOT NULL AND phone_normalized <> '';",
      { transaction },
    );
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.sequelize.query(
      "DROP INDEX IF EXISTS customers_phone_normalized_active;",
      { transaction },
    );
    await queryInterface.removeColumn("customers", "phone_normalized", {
      transaction,
    });
    await queryInterface.sequelize.query(
      "DROP INDEX IF EXISTS customers_email_active_unique;",
      { transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE UNIQUE INDEX customers_email_active_unique ON customers (lower(email)) WHERE archived_at IS NULL;",
      { transaction },
    );

    await queryInterface.removeIndex(
      "inquiries",
      "inquiries_entry_source_lifecycle_submitted",
      { transaction },
    );
    await queryInterface.removeIndex(
      "inquiries",
      "inquiries_record_type_lifecycle_submitted",
      { transaction },
    );
    await queryInterface.removeIndex(
      "inquiries",
      "inquiries_phone_normalized_submitted",
      { transaction },
    );
    await queryInterface.removeConstraint(
      "inquiries",
      "inquiries_entry_source_check",
      { transaction },
    );
    await queryInterface.removeConstraint(
      "inquiries",
      "inquiries_record_type_check",
      { transaction },
    );
    await queryInterface.removeColumn("inquiries", "phone_normalized", {
      transaction,
    });
    await queryInterface.removeColumn("inquiries", "created_by_user_id", {
      transaction,
    });
    await queryInterface.removeColumn("inquiries", "entry_source", {
      transaction,
    });
    await queryInterface.removeColumn("inquiries", "record_type", {
      transaction,
    });

    await queryInterface.sequelize.query(
      `DELETE FROM inquiry_wizard_definitions WHERE id = $1`,
      { bind: [wizardV3Id], transaction },
    );
    await queryInterface.sequelize.query(
      `UPDATE inquiry_wizard_definitions SET status = 'active', updated_at = NOW() WHERE version = 2`,
      { transaction },
    );
  });
}
