import { DataTypes } from "sequelize";

const now = new Date("2026-09-06T08:00:00.000Z");

const items = [
  ["51000000-0000-4000-8000-000000000001", "section", "hero", "home", 10],
  ["51000000-0000-4000-8000-000000000002", "section", "statement", "home", 20],
  ["51000000-0000-4000-8000-000000000003", "section", "why", "home", 40],
  ["51000000-0000-4000-8000-000000000004", "section", "process", "home", 50],
  ["51000000-0000-4000-8000-000000000005", "section", "products-intro", "home", 60],
  ["51000000-0000-4000-8000-000000000006", "section", "contact", "home", 70],
  ["51000000-0000-4000-8000-000000000007", "section", "footer", "global", 80],
  ["51000000-0000-4000-8000-000000000008", "section", "services-intro", "home", 25],
  ["51000000-0000-4000-8000-000000000011", "service", "web-applications", "home", 10, "code"],
  ["51000000-0000-4000-8000-000000000012", "service", "mobile-applications", "home", 20, "mobile"],
  ["51000000-0000-4000-8000-000000000013", "service", "business-systems", "home", 30, "database"],
  ["51000000-0000-4000-8000-000000000014", "service", "custom-software", "home", 40, "layers"],
  ["51000000-0000-4000-8000-000000000021", "navigation", "about", "global", 10, null, "/#about"],
  ["51000000-0000-4000-8000-000000000022", "navigation", "services", "global", 20, null, "/#services"],
  ["51000000-0000-4000-8000-000000000023", "navigation", "work", "global", 30, null, "/#work"],
  ["51000000-0000-4000-8000-000000000024", "navigation", "products", "global", 40, null, "/#products"],
  ["51000000-0000-4000-8000-000000000025", "navigation", "contact", "global", 50, null, "/#contact"],
  ["51000000-0000-4000-8000-000000000031", "page", "about", "pages", 10],
  ["51000000-0000-4000-8000-000000000032", "page", "services", "pages", 20],
  ["51000000-0000-4000-8000-000000000033", "page", "products", "pages", 30],
  ["51000000-0000-4000-8000-000000000034", "page", "contact", "pages", 40],
];

const translations = {
  hero: {
    en: ["Software solutions, without the complexity", "Your idea.", "Our software.", "We turn ideas into powerful digital systems that help businesses save time, grow faster, and work smarter.", "Build your idea", ["FAST|execution", "SMART|solutions", "REAL|business value"], "", "The Software Guys — Faster. Smarter. Software.", "We turn your idea into real software — faster and smarter."],
    ar: ["حلول برمجية بلا تعقيد", "فكرتك.", "برمجياتنا.", "نحوّل الأفكار إلى أنظمة رقمية قوية تساعد الشركات على توفير الوقت والنمو والعمل بذكاء.", "ابنِ فكرتك", ["سريع|في التنفيذ", "ذكي|في الحلول", "حقيقي|في قيمة الأعمال"], "", "The Software Guys — برمجيات أسرع وأذكى", "نحوّل فكرتك إلى برمجيات حقيقية بصورة أسرع وأذكى."],
  },
  statement: {
    en: ["THE SOFTWARE GUYS", "You don't need to speak tech.", "Just tell us the idea.", "We listen to the business behind the idea, challenge it when needed, simplify the technology, and build a solution that creates real value."],
    ar: ["THE SOFTWARE GUYS", "لا تحتاج أن تتحدث بلغة التقنية.", "فقط احكِ لنا فكرتك.", "نستمع إلى العمل وراء الفكرة، ونطوّرها عند الحاجة، ونبسّط التقنية، ثم نبني حلاً يحقق قيمة حقيقية."],
  },
  why: {
    en: ["Why The Software Guys?", "We don't just execute ideas.", "We enhance them.", "Our brand is built around deep idea understanding, speed, fair pricing, modern design and real business awareness.", "Start a conversation", ["Deep understanding of your idea", "Fast execution without cutting corners", "Fair, competitive pricing", "Modern UI/UX that people enjoy using", "Real understanding of how businesses work", "Technology explained in plain language"]],
    ar: ["لماذا The Software Guys؟", "نحن لا ننفذ الأفكار فقط.", "بل نطوّرها.", "علامتنا مبنية على الفهم العميق للفكرة، والسرعة، والسعر العادل، والتصميم الحديث، والوعي الحقيقي بالأعمال.", "ابدأ محادثة", ["فهم عميق لفكرتك", "تنفيذ سريع دون اختصار الجودة", "سعر عادل وتنافسي", "تجربة استخدام حديثة وممتعة", "فهم حقيقي لطريقة عمل الشركات", "شرح التقنية بلغة بسيطة"]],
  },
  process: {
    en: ["How we work", "From idea", "to reality.", "No technical jargon. No disappearing after delivery. Just a clear path from the first conversation to a working product.", "", ["Tell us your idea", "Understand the business", "Design the solution", "Build & iterate", "Launch", "Keep improving"]],
    ar: ["كيف نعمل", "من الفكرة", "إلى الواقع.", "بلا مصطلحات تقنية معقدة، وبلا اختفاء بعد التسليم؛ فقط طريق واضح من أول محادثة إلى منتج يعمل.", "", ["أخبرنا بفكرتك", "نفهم طبيعة العمل", "نصمم الحل", "نبني ونطوّر", "نطلق المنتج", "نواصل التحسين"]],
  },
  "products-intro": {
    en: ["Product innovation", "We don't only build", "for clients.", "We create our own software ideas and digital products too — built around real market problems and opportunities.", "Explore our products"],
    ar: ["ابتكار المنتجات", "نحن لا نبني", "للعملاء فقط.", "نبتكر أيضاً أفكارنا البرمجية ومنتجاتنا الرقمية المبنية حول مشكلات وفرص حقيقية في السوق.", "اكتشف منتجاتنا"],
  },
  contact: {
    en: ["Have an idea?", "Let's build", "something real.", "Tell us what you're trying to build. We'll help turn the idea into a clear, practical software solution.", "Talk to The Software Guys"],
    ar: ["لديك فكرة؟", "دعنا نبني", "شيئاً حقيقياً.", "أخبرنا بما تريد بناءه، وسنساعدك على تحويل الفكرة إلى حل برمجي واضح وعملي.", "تحدث مع The Software Guys"],
  },
  footer: {
    en: ["", "We turn your idea into real software — faster and smarter.", "", "© 2026 The Software Guys"],
    ar: ["", "نحوّل فكرتك إلى برمجيات حقيقية — بصورة أسرع وأذكى.", "", "© 2026 The Software Guys"],
  },
  "services-intro": {
    en: ["What we build", "Whatever your business needs,", "we build it.", "From a focused digital product to a complete business ecosystem, our job is to turn your vision into something real."],
    ar: ["ماذا نبني", "مهما كان ما يحتاجه عملك،", "نحن نبنيه.", "من منتج رقمي متخصص إلى منظومة أعمال متكاملة، مهمتنا أن نحوّل رؤيتك إلى واقع."],
  },
  "web-applications": { en: ["", "Web Applications", "", "Powerful websites, platforms, portals and dashboards built around your business.", "Explore"], ar: ["", "تطبيقات الويب", "", "مواقع ومنصات وبوابات ولوحات تحكم قوية مبنية حول احتياجات عملك.", "اكتشف المزيد"] },
  "mobile-applications": { en: ["", "Mobile Applications", "", "Modern mobile experiences designed for the people who use your product.", "Explore"], ar: ["", "تطبيقات الهاتف", "", "تجارب هاتف حديثة مصممة للأشخاص الذين يستخدمون منتجك.", "اكتشف المزيد"] },
  "business-systems": { en: ["", "Business Systems", "", "POS, CRM, inventory, booking, ERP and custom management systems.", "Explore"], ar: ["", "أنظمة الأعمال", "", "أنظمة نقاط بيع وعملاء ومخزون وحجوزات وموارد وحلول إدارة مخصصة.", "اكتشف المزيد"] },
  "custom-software": { en: ["", "Custom Software", "", "If your business needs it, we can design and build it from the ground up.", "Explore"], ar: ["", "برمجيات مخصصة", "", "إذا كان عملك يحتاج إليه، نستطيع تصميمه وبناءه من البداية.", "اكتشف المزيد"] },
  about: { en: ["", "About", "", "Who we are"], ar: ["", "من نحن", "", "من نحن"] },
  services: { en: ["", "Services", "", "What we build"], ar: ["", "خدماتنا", "", "ماذا نبني"] },
  work: { en: ["", "Why us", "", "Our work"], ar: ["", "لماذا نحن", "", "أعمالنا"] },
  products: { en: ["", "Products", "", "Our products"], ar: ["", "منتجاتنا", "", "منتجاتنا"] },
  navigationContact: { en: ["", "Contact", "", "Contact"], ar: ["", "تواصل معنا", "", "تواصل معنا"] },
  pageAbout: {
    en: ["Who we are", "We turn ideas into real digital systems.", "", "The Software Guys combines business understanding, fast execution, and modern design to create practical software solutions.", "Start a project", [], "We listen to the business behind every idea, simplify the technology, and build software that creates real value.", "About The Software Guys", "Learn how The Software Guys turns business ideas into practical, modern software."],
    ar: ["من نحن", "نحوّل الأفكار إلى أنظمة رقمية حقيقية.", "", "تجمع The Software Guys بين فهم الأعمال وسرعة التنفيذ والتصميم الحديث لبناء حلول برمجية عملية.", "ابدأ مشروعاً", [], "نستمع إلى العمل وراء كل فكرة، ونبسّط التقنية، ونبني برمجيات تحقق قيمة حقيقية.", "عن The Software Guys", "تعرّف على طريقة The Software Guys في تحويل أفكار الأعمال إلى برمجيات عملية وحديثة."],
  },
  pageServices: {
    en: ["Services", "Software built around your business.", "", "From focused web and mobile products to complete business systems and custom software.", "Start a project", [], "We design and build websites, platforms, mobile experiences, dashboards, booking tools, operational systems, and tailored digital products.", "Software development services", "Explore web, mobile, business-system, and custom-software services from The Software Guys."],
    ar: ["خدماتنا", "برمجيات مبنية حول احتياجات عملك.", "", "من منتجات الويب والهاتف المتخصصة إلى أنظمة الأعمال المتكاملة والبرمجيات المخصصة.", "ابدأ مشروعاً", [], "نصمم ونبني المواقع والمنصات وتجارب الهاتف ولوحات التحكم وأدوات الحجز والأنظمة التشغيلية والمنتجات الرقمية المخصصة.", "خدمات تطوير البرمجيات", "اكتشف خدمات الويب والهاتف وأنظمة الأعمال والبرمجيات المخصصة من The Software Guys."],
  },
  pageProducts: {
    en: ["Products", "Software ideas built for real opportunities.", "", "Our product portfolio stays private until each product has approved public information.", "Discuss a product", [], "Published product summaries will appear here only after their claims and release information are approved.", "Products from The Software Guys", "Explore approved digital products created by The Software Guys."],
    ar: ["منتجاتنا", "أفكار برمجية مبنية لفرص حقيقية.", "", "تظل تفاصيل منتجاتنا خاصة حتى اعتماد المعلومات المسموح بنشرها لكل منتج.", "ناقش منتجاً", [], "ستظهر ملخصات المنتجات المنشورة هنا فقط بعد اعتماد ادعاءاتها ومعلومات إصدارها.", "منتجات The Software Guys", "اكتشف المنتجات الرقمية المعتمدة التي تطورها The Software Guys."],
  },
  pageContact: {
    en: ["Contact", "Tell us what you want to build.", "", "A focused project brief helps us understand your idea and suggest a practical next step.", "Start your project", [], "Use our bilingual project inquiry to share the goal, users, timeline, and optional budget for your idea.", "Contact The Software Guys", "Start a software project with The Software Guys through our focused bilingual inquiry."],
    ar: ["تواصل معنا", "أخبرنا بما تريد بناءه.", "", "يساعدنا وصف واضح للمشروع على فهم فكرتك واقتراح الخطوة العملية التالية.", "ابدأ مشروعك", [], "استخدم نموذج طلب المشروع ثنائي اللغة لمشاركة الهدف والمستخدمين والإطار الزمني والميزانية الاختيارية لفكرتك.", "تواصل مع The Software Guys", "ابدأ مشروعاً برمجياً مع The Software Guys من خلال نموذج الطلب الواضح ثنائي اللغة."],
  },
};

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable("content_items", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      kind: { type: DataTypes.STRING(24), allowNull: false },
      key: { type: DataTypes.STRING(120), allowNull: false },
      placement: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "global" },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      icon_key: { type: DataTypes.STRING(40), allowNull: true },
      href: { type: DataTypes.STRING(300), allowNull: true },
      publication_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "draft" },
      published_at: { type: DataTypes.DATE, allowNull: true },
      created_by_user_id: { type: DataTypes.UUID, allowNull: true, references: { model: "users", key: "id" }, onUpdate: "CASCADE", onDelete: "SET NULL" },
      updated_by_user_id: { type: DataTypes.UUID, allowNull: true, references: { model: "users", key: "id" }, onUpdate: "CASCADE", onDelete: "SET NULL" },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint("content_items", { fields: ["kind"], type: "check", name: "content_items_kind_check", where: { kind: ["page", "section", "service", "product", "navigation", "setting"] }, transaction });
    await queryInterface.addConstraint("content_items", { fields: ["publication_status"], type: "check", name: "content_items_publication_status_check", where: { publication_status: ["draft", "published", "archived"] }, transaction });
    await queryInterface.addConstraint("content_items", { fields: ["kind", "key"], type: "unique", name: "content_items_kind_key_unique", transaction });
    await queryInterface.addIndex("content_items", ["publication_status", "placement", "kind", "sort_order"], { name: "content_items_public_listing", transaction });

    await queryInterface.createTable("content_translations", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      content_item_id: { type: DataTypes.UUID, allowNull: false, references: { model: "content_items", key: "id" }, onUpdate: "CASCADE", onDelete: "CASCADE" },
      locale: { type: DataTypes.STRING(2), allowNull: false },
      label: { type: DataTypes.STRING(160), allowNull: false, defaultValue: "" },
      title: { type: DataTypes.STRING(240), allowNull: false, defaultValue: "" },
      accent: { type: DataTypes.STRING(240), allowNull: false, defaultValue: "" },
      summary: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
      body: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
      cta_label: { type: DataTypes.STRING(160), allowNull: false, defaultValue: "" },
      items: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
      seo_title: { type: DataTypes.STRING(70), allowNull: false, defaultValue: "" },
      seo_description: { type: DataTypes.STRING(170), allowNull: false, defaultValue: "" },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint("content_translations", { fields: ["locale"], type: "check", name: "content_translations_locale_check", where: { locale: ["ar", "en"] }, transaction });
    await queryInterface.addConstraint("content_translations", { fields: ["content_item_id", "locale"], type: "unique", name: "content_translations_item_locale_unique", transaction });

    await queryInterface.bulkInsert("content_items", items.map(([id, kind, key, placement, sortOrder, iconKey = null, href = null]) => ({ id, kind, key, placement, sort_order: sortOrder, icon_key: iconKey, href, publication_status: "published", published_at: now, created_at: now, updated_at: now })), { transaction });
    let counter = 1;
    const rows = [];
    for (const [id, kind, key] of items) {
      const sourceKey = kind === "navigation" && key === "contact"
        ? "navigationContact"
        : kind === "page"
          ? `page${key[0].toUpperCase()}${key.slice(1)}`
          : key;
      for (const locale of ["ar", "en"]) {
        const [label = "", title = "", accent = "", summary = "", ctaLabel = "", list = [], body = "", seoTitle = "", seoDescription = ""] = translations[sourceKey][locale];
        rows.push({ id: `52000000-0000-4000-8000-${String(counter++).padStart(12, "0")}`, content_item_id: id, locale, label, title, accent, summary, body, cta_label: ctaLabel, items: JSON.stringify(list), seo_title: seoTitle, seo_description: seoDescription, created_at: now, updated_at: now });
      }
    }
    await queryInterface.bulkInsert("content_translations", rows, { transaction });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("content_translations", { transaction });
    await queryInterface.dropTable("content_items", { transaction });
  });
}
