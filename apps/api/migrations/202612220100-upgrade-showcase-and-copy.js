import { DataTypes } from "sequelize";

const wizardV2Id = "30000000-0000-4000-8000-000000000002";

const wizardV2Definition = {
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
            en: "Estimated budget (optional)",
            ar: "الميزانية التقديرية (اختياري)",
          },
          options: [
            ["under-50k", "Under EGP 50,000", "أقل من 50,000 جنيه"],
            ["50k-100k", "EGP 50,000 – 100,000", "50,000 – 100,000 جنيه"],
            ["100k-250k", "EGP 100,000 – 250,000", "100,000 – 250,000 جنيه"],
            ["250k-plus", "EGP 250,000+", "250,000 جنيه فأكثر"],
            ["undecided", "Need an estimate first", "أحتاج تسعيراً أولاً"],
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
          id: "email",
          type: "email",
          required: true,
          maxLength: 320,
          label: { en: "Email address", ar: "البريد الإلكتروني" },
        },
        {
          id: "phone",
          type: "tel",
          required: false,
          maxLength: 40,
          label: { en: "Phone / WhatsApp number (optional)", ar: "رقم الهاتف / واتساب (اختياري)" },
        },
        {
          id: "company",
          type: "text",
          required: false,
          maxLength: 160,
          label: { en: "Company or brand name (optional)", ar: "اسم الشركة أو العلامة التجارية (اختياري)" },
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

const englishContentUpdates = {
  "51000000-0000-4000-8000-000000000001": {
    label: "THE SOFTWARE GUYS · CUSTOM SOFTWARE STUDIO",
    title: "Your idea.",
    accent: "Our software.",
    summary:
      "Websites, mobile apps, and internal business systems built around how your company actually runs — delivered fast, priced clearly, and 100% yours.",
    cta_label: "Start a Project",
    items: JSON.stringify([
      "WEEKS, NOT MONTHS|Working builds from day one",
      "BUILT TO FIT|Designed around your real operations",
      "100% YOURS|Full ownership of your system and data",
    ]),
    seo_title: "The Software Guys — Custom Software, Websites & Mobile Apps",
    seo_description:
      "Websites, mobile apps, and custom business systems built around how your company runs — fast delivery, transparent pricing, full ownership.",
  },
  "51000000-0000-4000-8000-000000000002": {
    label: "THE SOFTWARE GUYS",
    title: "Run your business.",
    accent: "We build the software.",
    summary:
      "Tell us where work slows down, where orders slip between WhatsApp and spreadsheets, or what you want to launch next. We build the exact system your team needs — clear scope, fixed milestones, and built to last.",
  },
  "51000000-0000-4000-8000-000000000008": {
    label: "What we build",
    title: "Whatever your business needs,",
    accent: "we build it.",
    summary:
      "From high-converting websites and customer mobile apps to full internal operations systems, everything is built around your actual workflow.",
  },
  "51000000-0000-4000-8000-000000000011": {
    title: "Websites & Online Stores",
    summary:
      "Company websites, booking sites, and online stores built for fast loading, mobile buyers, and direct sales.",
    cta_label: "Discuss a website",
  },
  "51000000-0000-4000-8000-000000000012": {
    title: "Mobile Apps",
    summary:
      "Customer and team apps for ordering, bookings, loyalty, and field operations — reliable on iOS and Android.",
    cta_label: "Discuss a mobile app",
  },
  "51000000-0000-4000-8000-000000000013": {
    title: "Operations & Management Systems",
    summary:
      "Sales, inventory, invoicing, bookings, customer records, and branch reporting connected in one clean workspace.",
    cta_label: "Discuss a system",
  },
  "51000000-0000-4000-8000-000000000014": {
    title: "Custom Software",
    summary:
      "When ready-made subscriptions don't fit your pricing, branches, or workflow, we build a system that does.",
    cta_label: "Discuss a custom build",
  },
  "51000000-0000-4000-8000-000000000003": {
    label: "Why The Software Guys?",
    title: "We don't just build features.",
    accent: "We solve business problems.",
    summary:
      "Every project starts with how your company operates and makes money — backed by rapid delivery, honest pricing, and clean design.",
    cta_label: "Start a Project",
    items: JSON.stringify([
      "Commercial understanding before a single screen is designed",
      "Weekly working demos instead of months of silence",
      "Clear scope and transparent pricing tied to deliverables",
      "Clean interfaces your team learns in minutes",
      "Built for real Egyptian & MENA operations — Arabic and English",
      "Direct support after launch — we never vanish after handover",
    ]),
  },
  "51000000-0000-4000-8000-000000000004": {
    label: "How we work",
    title: "From idea",
    accent: "to live system.",
    summary:
      "Clear milestones, weekly previews, and full visibility from discovery call to launch day.",
    items: JSON.stringify([
      "Scope & Goals",
      "Workflow Mapping",
      "Clickable Prototype",
      "Weekly Builds",
      "Launch & Onboarding",
      "Ongoing Support",
    ]),
  },
  "51000000-0000-4000-8000-000000000005": {
    label: "Product innovation",
    title: "We don't only build",
    accent: "for clients.",
    summary:
      "We also design, launch, and operate our own software products — so we know firsthand what it takes to ship software that holds up under daily real-world pressure.",
    cta_label: "Ask about our products",
  },
  "51000000-0000-4000-8000-000000000006": {
    label: "Start a project",
    title: "Ready to build",
    accent: "your next system?",
    summary:
      "Share a quick brief about what your business needs. Our team will review it and come back with a practical plan, timeline, and estimate.",
    cta_label: "Start Your Project",
  },
  "51000000-0000-4000-8000-000000000007": {
    title: "Custom websites, mobile apps, and business systems — delivered faster, built to fit, and 100% yours.",
    summary: "© 2026 The Software Guys. All rights reserved.",
  },
};

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    // 1. Add showcase client & external link fields to projects
    await queryInterface.addColumn(
      "projects",
      "client_name",
      { type: DataTypes.STRING(160), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "client_industry",
      { type: DataTypes.STRING(120), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "live_url",
      { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "presentation_url",
      { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "hero_video_storage_key",
      { type: DataTypes.STRING(260), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "hero_video_mime_type",
      { type: DataTypes.STRING(80), allowNull: false, defaultValue: "" },
      { transaction },
    );
    await queryInterface.addColumn(
      "projects",
      "hero_video_byte_size",
      { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      { transaction },
    );

    // 2. Publish jargon-free v2 inquiry wizard definition
    await queryInterface.sequelize.query(
      `UPDATE inquiry_wizard_definitions SET status = 'retired', updated_at = NOW() WHERE status = 'active'`,
      { transaction },
    );
    await queryInterface.bulkInsert(
      "inquiry_wizard_definitions",
      [
        {
          id: wizardV2Id,
          version: 2,
          status: "active",
          definition: JSON.stringify(wizardV2Definition),
          published_at: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      { transaction },
    );

    // 3. Upgrade seeded English homepage marketing copy to real, jargon-free business copy
    for (const [contentItemId, fields] of Object.entries(englishContentUpdates)) {
      const sets = Object.keys(fields)
        .map((column, index) => `${column} = $${index + 1}`)
        .join(", ");
      const values = [...Object.values(fields), contentItemId];
      await queryInterface.sequelize.query(
        `UPDATE content_translations SET ${sets}, updated_at = NOW() WHERE content_item_id = $${values.length} AND locale = 'en'`,
        { bind: values, transaction },
      );
    }
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.sequelize.query(
      `DELETE FROM inquiry_wizard_definitions WHERE id = $1`,
      { bind: [wizardV2Id], transaction },
    );
    await queryInterface.sequelize.query(
      `UPDATE inquiry_wizard_definitions SET status = 'active', updated_at = NOW() WHERE version = 1`,
      { transaction },
    );
    await queryInterface.removeColumn("projects", "hero_video_byte_size", { transaction });
    await queryInterface.removeColumn("projects", "hero_video_mime_type", { transaction });
    await queryInterface.removeColumn("projects", "hero_video_storage_key", { transaction });
    await queryInterface.removeColumn("projects", "presentation_url", { transaction });
    await queryInterface.removeColumn("projects", "live_url", { transaction });
    await queryInterface.removeColumn("projects", "client_industry", { transaction });
    await queryInterface.removeColumn("projects", "client_name", { transaction });
  });
}
