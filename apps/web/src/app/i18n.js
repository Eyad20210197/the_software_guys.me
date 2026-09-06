export const locales = ["ar", "en"];

const dictionaries = {
  ar: {
    metadata: { title: "The Software Guys — برمجيات أسرع وأذكى", description: "نحوّل فكرتك إلى برمجيات حقيقية بصورة أسرع وأذكى." },
    languageName: "English",
    publicSite: {
      nav: { about: "من نحن", services: "خدماتنا", work: "لماذا نحن", products: "منتجاتنا", contact: "تواصل معنا", cta: "ابدأ مشروعك", menu: "فتح القائمة" },
      hero: {
        eyebrow: "حلول برمجية بلا تعقيد", title: "فكرتك.", accent: "برمجياتنا.",
        lead: "نحوّل الأفكار إلى أنظمة رقمية قوية تساعد الشركات على توفير الوقت والنمو والعمل بذكاء.",
        primary: "ابنِ فكرتك", secondary: "شاهد أعمالنا", ready: "جاهزون للبناء.", idea: "فكرة", reality: "واقع",
        proof: [["سريع", "في التنفيذ"], ["ذكي", "في الحلول"], ["حقيقي", "في قيمة الأعمال"]],
      },
      statement: { label: "THE SOFTWARE GUYS", title: "لا تحتاج أن تتحدث بلغة التقنية.", accent: "فقط احكِ لنا فكرتك.", text: "نستمع إلى العمل وراء الفكرة، ونطوّرها عند الحاجة، ونبسّط التقنية، ثم نبني حلاً يحقق قيمة حقيقية." },
      services: {
        label: "ماذا نبني", title: "مهما كان ما يحتاجه عملك،", accent: "نحن نبنيه.",
        intro: "من منتج رقمي متخصص إلى منظومة أعمال متكاملة، مهمتنا أن نحوّل رؤيتك إلى واقع.", explore: "اكتشف المزيد",
        cards: [
          { title: "تطبيقات الويب", slug: "web-applications", text: "مواقع ومنصات وبوابات ولوحات تحكم قوية مبنية حول احتياجات عملك." },
          { title: "تطبيقات الهاتف", slug: "mobile-applications", text: "تجارب هاتف حديثة مصممة للأشخاص الذين يستخدمون منتجك." },
          { title: "أنظمة الأعمال", slug: "business-systems", text: "أنظمة نقاط بيع وعملاء ومخزون وحجوزات وموارد وحلول إدارة مخصصة." },
          { title: "برمجيات مخصصة", slug: "custom-software", text: "إذا كان عملك يحتاج إليه، نستطيع تصميمه وبناءه من البداية." },
        ],
      },
      why: {
        label: "لماذا THE SOFTWARE GUYS؟", title: "نحن لا ننفذ", accent: "الأفكار فقط.", ending: "بل نطوّرها.",
        text: "علامتنا مبنية على الفهم العميق للفكرة، والسرعة، والسعر العادل، والتصميم الحديث، والوعي الحقيقي بالأعمال.", cta: "ابدأ محادثة",
        reasons: ["فهم عميق لفكرتك", "تنفيذ سريع دون اختصار الجودة", "سعر عادل وتنافسي", "تجربة استخدام حديثة وممتعة", "فهم حقيقي لطريقة عمل الشركات", "شرح التقنية بلغة بسيطة"],
      },
      process: {
        label: "كيف نعمل", title: "من", accent: "الفكرة", ending: "إلى الواقع.",
        text: "بلا مصطلحات تقنية معقدة، وبلا اختفاء بعد التسليم؛ فقط طريق واضح من أول محادثة إلى منتج يعمل.",
        steps: ["أخبرنا بفكرتك", "نفهم طبيعة العمل", "نصمم الحل", "نبني ونطوّر", "نطلق المنتج", "نواصل التحسين"],
      },
      products: { label: "ابتكار المنتجات", title: "نحن لا نبني", accent: "للعملاء فقط.", text: "نبتكر أيضاً أفكارنا البرمجية ومنتجاتنا الرقمية المبنية حول مشكلات وفرص حقيقية في السوق.", cta: "اكتشف منتجاتنا", build: "نبني", innovate: "نبتكر" },
      contact: { label: "لديك فكرة؟", title: "دعنا نبني", accent: "شيئاً حقيقياً.", text: "أخبرنا بما تريد بناءه، وسنساعدك على تحويل الفكرة إلى حل برمجي واضح وعملي.", cta: "تحدث مع The Software Guys" },
      footer: { text: "نحوّل فكرتك إلى برمجيات حقيقية — بصورة أسرع وأذكى.", copyright: "© 2026 The Software Guys" },
    },
    auth: {
      eyebrow: "بوابة الفريق", title: "مرحباً بعودتك", description: "سجّل الدخول لإدارة المحتوى وطلبات المشاريع والمبيعات.",
      email: "البريد الإلكتروني", password: "كلمة المرور", submit: "تسجيل الدخول", submitting: "جارٍ تسجيل الدخول…",
      genericError: "تعذّر تسجيل الدخول. راجع بياناتك وحاول مرة أخرى.",
      acceptTitle: "أنشئ حسابك", acceptDescription: "اختر كلمة مرور قوية لإكمال الدعوة.",
      confirmPassword: "تأكيد كلمة المرور", accept: "إكمال الدعوة", accepting: "جارٍ إنشاء الحساب…",
      passwordMismatch: "كلمتا المرور غير متطابقتين.", invalidInvitation: "هذه الدعوة غير صالحة أو انتهت مدتها.",
    },
    dashboard: {
      title: "مساحة العمل", welcome: "مرحباً", signedInAs: "أنت مسجّل كـ", signOut: "تسجيل الخروج",
      overview: "نظرة عامة", projects: "المشاريع", inquiries: "طلبات المشاريع", sales: "المبيعات",
      content: "المحتوى", users: "المستخدمون", unavailable: "ستظهر هذه المساحة عند اكتمال المرحلة الخاصة بها.",
    },
    roles: {
      "platform-admin": "مدير المنصة", "marketing-manager": "مدير التسويق",
      "sales-manager": "مدير المبيعات", "sales-employee": "موظف مبيعات",
    },
    team: {
      title: "إدارة الفريق", invite: "دعوة عضو", name: "الاسم", email: "البريد الإلكتروني", role: "الدور",
      send: "إنشاء الدعوة", sending: "جارٍ الإنشاء…", active: "نشط", inactive: "غير نشط",
      deactivate: "إيقاف", activate: "تفعيل", invitationLink: "رابط الدعوة — انسخه الآن فلن يظهر مرة أخرى",
      loadError: "تعذّر تحميل أعضاء الفريق.", actionError: "تعذّر إكمال الإجراء.", refresh: "تحديث الحسابات", refreshing: "جارٍ التحديث…",
    },
  },
  en: {
    metadata: { title: "The Software Guys — Faster. Smarter. Software.", description: "We turn your idea into real software — faster and smarter." },
    languageName: "العربية",
    publicSite: {
      nav: { about: "About", services: "Services", work: "Why us", products: "Products", contact: "Contact", cta: "Let's build", menu: "Toggle menu" },
      hero: {
        eyebrow: "Software solutions, without the complexity", title: "Your idea.", accent: "Our software.",
        lead: "We turn ideas into powerful digital systems that help businesses save time, grow faster, and work smarter.",
        primary: "Build your idea", secondary: "See our work", ready: "Ready to build.", idea: "idea", reality: "reality",
        proof: [["FAST", "execution"], ["SMART", "solutions"], ["REAL", "business value"]],
      },
      statement: { label: "THE SOFTWARE GUYS", title: "You don't need to speak tech.", accent: "Just tell us the idea.", text: "We listen to the business behind the idea, challenge it when needed, simplify the technology, and build a solution that creates real value." },
      services: {
        label: "What we build", title: "Whatever your business needs,", accent: "we build it.",
        intro: "From a focused digital product to a complete business ecosystem, our job is to turn your vision into something real.", explore: "Explore",
        cards: [
          { title: "Web Applications", slug: "web-applications", text: "Powerful websites, platforms, portals and dashboards built around your business." },
          { title: "Mobile Applications", slug: "mobile-applications", text: "Modern mobile experiences designed for the people who use your product." },
          { title: "Business Systems", slug: "business-systems", text: "POS, CRM, inventory, booking, ERP and custom management systems." },
          { title: "Custom Software", slug: "custom-software", text: "If your business needs it, we can design and build it from the ground up." },
        ],
      },
      why: {
        label: "Why The Software Guys?", title: "We don't just", accent: "execute ideas.", ending: "We enhance them.",
        text: "Our brand is built around deep idea understanding, speed, fair pricing, modern design and real business awareness.", cta: "Start a conversation",
        reasons: ["Deep understanding of your idea", "Fast execution without cutting corners", "Fair, competitive pricing", "Modern UI/UX that people enjoy using", "Real understanding of how businesses work", "Technology explained in plain language"],
      },
      process: {
        label: "How we work", title: "From", accent: "idea", ending: "to reality.",
        text: "No technical jargon. No disappearing after delivery. Just a clear path from the first conversation to a working product.",
        steps: ["Tell us your idea", "Understand the business", "Design the solution", "Build & iterate", "Launch", "Keep improving"],
      },
      products: { label: "Product innovation", title: "We don't only build", accent: "for clients.", text: "We create our own software ideas and digital products too — built around real market problems and opportunities.", cta: "Explore our products", build: "BUILD", innovate: "INNOVATE" },
      contact: { label: "Have an idea?", title: "Let's build", accent: "something real.", text: "Tell us what you're trying to build. We'll help turn the idea into a clear, practical software solution.", cta: "Talk to The Software Guys" },
      footer: { text: "We turn your idea into real software — faster and smarter.", copyright: "© 2026 The Software Guys" },
    },
    auth: {
      eyebrow: "Team portal", title: "Welcome back", description: "Sign in to manage content, project inquiries, and sales work.",
      email: "Email address", password: "Password", submit: "Sign in", submitting: "Signing in…",
      genericError: "We could not sign you in. Check your details and try again.",
      acceptTitle: "Create your account", acceptDescription: "Choose a strong password to complete your invitation.",
      confirmPassword: "Confirm password", accept: "Complete invitation", accepting: "Creating account…",
      passwordMismatch: "The passwords do not match.", invalidInvitation: "This invitation is invalid or has expired.",
    },
    dashboard: {
      title: "Workspace", welcome: "Welcome", signedInAs: "You are signed in as", signOut: "Sign out",
      overview: "Overview", projects: "Projects", inquiries: "Inquiries", sales: "Sales", content: "Content",
      users: "Users", unavailable: "This area will appear when its delivery phase is complete.",
    },
    roles: {
      "platform-admin": "Platform administrator", "marketing-manager": "Marketing manager",
      "sales-manager": "Sales manager", "sales-employee": "Sales employee",
    },
    team: {
      title: "Team management", invite: "Invite a team member", name: "Name", email: "Email address", role: "Role",
      send: "Create invitation", sending: "Creating…", active: "Active", inactive: "Inactive",
      deactivate: "Deactivate", activate: "Activate", invitationLink: "Invitation link — copy it now; it will not be shown again",
      loadError: "Team members could not be loaded.", actionError: "The action could not be completed.", refresh: "Refresh accounts", refreshing: "Refreshing…",
    },
  },
};

export function isLocale(locale) { return locales.includes(locale); }
export function getDictionary(locale) { return dictionaries[locale]; }
