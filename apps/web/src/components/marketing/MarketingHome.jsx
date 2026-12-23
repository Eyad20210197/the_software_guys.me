"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Globe,
  LayoutDashboard,
  Menu,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { buildWhatsAppUrl } from "../../lib/contact-links.js";
import { WhatsAppIcon } from "../icons/SocialIcons.jsx";
import PublicProjects from "../projects/PublicProjects.jsx";
import BrandLogo from "./BrandLogo.jsx";
import BrandMarquee from "./BrandMarquee.jsx";
import Footer from "./Footer.jsx";
import InteractiveProcess3D from "./InteractiveProcess3D.jsx";
import QuickCallbackBand from "./QuickCallbackBand.jsx";
import Scroll3DRuntime from "./Scroll3DRuntime.jsx";
import TiltCard3D from "./TiltCard3D.jsx";

const serviceIcons = {
  "web-applications": Globe,
  "mobile-applications": Smartphone,
  "business-systems": LayoutDashboard,
  "custom-software": Sparkles,
  code: Globe,
  mobile: Smartphone,
  database: LayoutDashboard,
  layers: Sparkles,
};

const LEGACY_EN_JARGON_MAP = {
  "Web Applications": "Websites & Online Stores",
  "Mobile Applications": "Mobile Apps",
  "Business Systems": "Operations & Management Systems",
  "Custom Software": "Custom Software",
  "POS, CRM, inventory, booking, ERP and custom management systems.":
    "Sales, inventory, invoicing, bookings, customer records, and branch reporting connected in one clean workspace.",
  "Modern UI/UX that people enjoy using":
    "Clean interfaces your team learns in minutes",
  "Build & iterate": "Weekly Builds",
  "Software solutions, without the complexity":
    "THE SOFTWARE GUYS · CUSTOM SOFTWARE STUDIO",
  "FAST|execution": "WEEKS, NOT MONTHS|Working builds from day one",
  "SMART|solutions": "BUILT TO FIT|Designed around your real workflow",
  "REAL|business value": "100% YOURS|Full ownership on delivery",
};

function plainEnglish(value, isAr) {
  if (isAr || typeof value !== "string") return value;
  return LEGACY_EN_JARGON_MAP[value] || value;
}

function localHref(href, locale) {
  if (!href) return `/${locale}`;
  if (href.startsWith("/#")) return `/${locale}${href.slice(1)}`;
  return href;
}

export default function MarketingHome({
  locale,
  content = {},
  staticSite = {},
  messages,
  projectMessages,
  faqMessages,
  initialProjects = [],
  brands = [],
}) {
  const [open, setOpen] = useState(false);
  const otherLocale = locale === "ar" ? "en" : "ar";
  const inquiryHref = `/${locale}/start-project`;
  const {
    sections = {},
    services = [],
    products = [],
    navigation: dynamicNavigation = [],
  } = content;
  const isAr = locale === "ar";

  const defaultNav = [
    {
      id: "about",
      title: staticSite?.nav?.about || (isAr ? "من نحن" : "About"),
      href: "/#about",
    },
    {
      id: "services",
      title: staticSite?.nav?.services || (isAr ? "خدماتنا" : "What we build"),
      href: "/#services",
    },
    {
      id: "process",
      title: isAr ? "كيف نعمل" : "How it works",
      href: "/#process",
    },
    {
      id: "why",
      title: isAr ? "لماذا نحن" : "Why us",
      href: "/#why",
    },
    {
      id: "faq",
      title: staticSite?.nav?.faq || (isAr ? "الأسئلة الشائعة" : "FAQ"),
      href: "/#faq",
    },
  ];
  const navigation = dynamicNavigation.length ? dynamicNavigation : defaultNav;

  const hero = sections.hero
    ? {
        ...sections.hero,
        label: plainEnglish(sections.hero.label, isAr),
        items: (sections.hero.items || []).map((item) => plainEnglish(item, isAr)),
      }
    : {
        label:
          staticSite?.hero?.eyebrow ||
          (isAr
            ? "حلول برمجية بلا تعقيد"
            : "THE SOFTWARE GUYS · CUSTOM SOFTWARE STUDIO"),
        title: staticSite?.hero?.title || (isAr ? "فكرتك." : "Your idea."),
        accent:
          staticSite?.hero?.accent || (isAr ? "برمجياتنا." : "Our software."),
        summary:
          staticSite?.hero?.lead ||
          (isAr
            ? "نحوّل الأفكار إلى أنظمة رقمية قوية تساعد الشركات على توفير الوقت والنمو والعمل بذكاء."
            : "Websites, mobile apps, and internal business systems built around how your company actually runs — delivered fast, priced clearly, and 100% yours."),
        ctaLabel: staticSite?.hero?.primary || messages.startProject,
        items: staticSite?.hero?.proof?.map(([k, v]) => `${k}|${v}`) || [],
      };

  const statement = sections.statement || {
    label: staticSite?.statement?.label || "THE SOFTWARE GUYS",
    title:
      staticSite?.statement?.title ||
      (isAr
        ? "لا تحتاج أن تتحدث بلغة التقنية."
        : "Run your business."),
    accent:
      staticSite?.statement?.accent ||
      (isAr ? "فقط احكِ لنا فكرتك." : "We build the software."),
    summary:
      staticSite?.statement?.text ||
      (isAr
        ? "نستمع إلى العمل وراء الفكرة، ونطوّرها عند الحاجة، ونبسّط التقنية، ثم نبني حلاً يحقق قيمة حقيقية."
        : "Tell us where operations slow down, where orders slip between WhatsApp and spreadsheets, or what you want to launch next. We build the exact system your team needs — clear scope, fixed milestones, and built to last."),
  };

  const servicesIntro = sections["services-intro"] || {
    label: staticSite?.services?.label || (isAr ? "ماذا نبني" : "What we build"),
    title:
      staticSite?.services?.title ||
      (isAr ? "مهما كان ما يحتاجه عملك،" : "Whatever your business needs,"),
    accent:
      staticSite?.services?.accent || (isAr ? "نحن نبنيه." : "we build it."),
    summary:
      staticSite?.services?.intro ||
      (isAr
        ? "من منتج رقمي متخصص إلى منظومة أعمال متكاملة، مهمتنا أن نحوّل رؤيتك إلى واقع."
        : "From high-converting websites and customer mobile apps to full internal operations systems, everything is built around your actual workflow."),
  };

  const staticOutcomes = (staticSite?.services?.cards || []).reduce((acc, card) => {
    if (card.slug && card.outcome) acc[card.slug] = card.outcome;
    return acc;
  }, {});

  const servicesList = services.length
    ? services.map((service) => ({
        ...service,
        title: plainEnglish(service.title, isAr),
        summary: plainEnglish(service.summary, isAr),
        outcome: staticOutcomes[service.key] || staticOutcomes[service.iconKey] || "",
      }))
    : staticSite?.services?.cards?.map((card, i) => ({
        id: card.slug || String(i),
        iconKey: card.slug,
        title: card.title,
        summary: card.text,
        outcome: card.outcome || "",
        ctaLabel: staticSite?.services?.explore || messages.explore,
      })) || [];

  const why = sections.why
    ? {
        ...sections.why,
        items: (sections.why.items || []).map((item) => plainEnglish(item, isAr)),
      }
    : {
        label:
          staticSite?.why?.label ||
          (isAr ? "لماذا The Software Guys؟" : "Why The Software Guys?"),
        title:
          staticSite?.why?.title ||
          (isAr ? "نحن لا ننفذ الأفكار فقط." : "We don't just"),
        accent: staticSite?.why?.accent
          ? `${staticSite.why.accent} ${staticSite.why.ending || ""}`.trim()
          : isAr
            ? "بل نطوّرها."
            : "build features. We solve business problems.",
        summary:
          staticSite?.why?.text ||
          (isAr
            ? "علامتنا مبنية على الفهم العميق للفكرة، والسرعة، والسعر العادل، والتصميم الحديث، والوعي الحقيقي بالأعمال."
            : "Every project starts with how your company operates and makes money — backed by rapid delivery, honest pricing, and clean design."),
        ctaLabel:
          staticSite?.why?.cta ||
          (isAr ? "ابدأ محادثة" : "Start a Project"),
        items: staticSite?.why?.reasons || [],
      };

  const process = sections.process
    ? {
        ...sections.process,
        items: (sections.process.items || []).map((item) =>
          plainEnglish(item, isAr),
        ),
      }
    : {
        label: staticSite?.process?.label || (isAr ? "كيف نعمل" : "How we work"),
        title: staticSite?.process?.title
          ? `${staticSite.process.title} ${staticSite.process.accent || ""}`.trim()
          : isAr
            ? "من الفكرة"
            : "From idea",
        accent:
          staticSite?.process?.ending ||
          staticSite?.process?.accent ||
          (isAr ? "إلى الواقع." : "to live system."),
        summary:
          staticSite?.process?.text ||
          (isAr
            ? "بلا مصطلحات تقنية معقدة، وبلا اختفاء بعد التسليم؛ فقط طريق واضح من أول محادثة إلى منتج يعمل."
            : "Clear milestones, weekly previews, and full visibility from discovery call to launch day."),
        items: staticSite?.process?.steps || [],
      };

  const productsIntro = sections["products-intro"] || {
    label:
      staticSite?.products?.label ||
      (isAr ? "ابتكار المنتجات" : "Product innovation"),
    title:
      staticSite?.products?.title ||
      (isAr ? "نحن لا نبني" : "We don't only build"),
    accent:
      staticSite?.products?.accent || (isAr ? "للعملاء فقط." : "for clients."),
    summary:
      staticSite?.products?.text ||
      (isAr
        ? "نبتكر أيضاً أفكارنا البرمجية ومنتجاتنا الرقمية المبنية حول مشكلات وفرص حقيقية في السوق."
        : "We also design, launch, and operate our own software products — so we know firsthand what it takes to ship software that holds up under daily real-world pressure."),
    ctaLabel:
      staticSite?.products?.cta ||
      (isAr ? "اكتشف منتجاتنا" : "Ask about our products"),
  };

  const contact = sections.contact || {
    label:
      staticSite?.contact?.label ||
      (isAr ? "لديك فكرة؟" : "Start a project"),
    title: staticSite?.contact?.title || (isAr ? "دعنا نبني" : "Ready to build"),
    accent:
      staticSite?.contact?.accent ||
      (isAr ? "شيئاً حقيقياً." : "your next system?"),
    summary:
      staticSite?.contact?.text ||
      (isAr
        ? "أخبرنا بما تريد بناءه، وسنساعدك على تحويل الفكرة إلى حل برمجي واضح وعملي."
        : "Share a quick brief about what your business needs. Our team will review it and come back with a clear plan, timeline, and estimate."),
    ctaLabel:
      staticSite?.contact?.cta ||
      (isAr ? "تحدث مع The Software Guys" : "Start Your Project"),
  };

  const footer = sections.footer || {
    title: staticSite?.footer?.text,
    summary: staticSite?.footer?.copyright,
  };

  const faq = faqMessages || staticSite?.faq;
  const quickContact = staticSite?.quickContact;
  const whatsappUrl = buildWhatsAppUrl({ locale });
  const heroChips = staticSite?.heroChips || {
    top: isAr ? "ويب · موبايل · أنظمة" : "Web · Mobile · Systems",
    bottom: isAr ? "بناء سريع وقابل للتوسع" : "Built to scale with you",
  };

  return (
    <main className="tsg-public-root">
      <Scroll3DRuntime />

      {/* Sticky Glassmorphic Navigation */}
      <header className="tsg-nav" data-studio-nav="true" data-scrolled="false">
        <div className="tsg-shell tsg-nav-inner">
          <a className="tsg-nav-brand" href="#top" aria-label={messages.home}>
            <BrandLogo variant="light" />
          </a>

          <nav
            className={`tsg-nav-links ${open ? "is-open" : ""}`}
            aria-label={messages.primaryNavigation}
          >
            {navigation.map((item) => (
              <Link
                href={localHref(item.href, locale)}
                onClick={() => setOpen(false)}
                key={item.id}
              >
                {item.title}
              </Link>
            ))}
            <Link
              className="tsg-nav-mobile-cta"
              href={inquiryHref}
              onClick={() => setOpen(false)}
            >
              {staticSite?.nav?.cta || messages.startProject}
              <ArrowRight size={17} />
            </Link>
          </nav>

          <div className="tsg-nav-actions">
            <Link
              className="tsg-lang-pill"
              href={`/${otherLocale}`}
              aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
            >
              {isAr ? "EN" : "العربية"}
            </Link>
            <Link className="tsg-nav-cta" href={inquiryHref}>
              {staticSite?.nav?.cta || messages.startProject}
              <ArrowRight size={16} />
            </Link>
            <button
              className="tsg-menu-btn"
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-label={messages.menu}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* 1. 3D Interactive Hero Stage */}
      {hero && (
        <section className="tsg-hero" id="top" data-depth-3d>
          <div className="tsg-hero-grid" aria-hidden="true" />
          <div className="tsg-hero-glow is-one" aria-hidden="true" />
          <div className="tsg-hero-glow is-two" aria-hidden="true" />

          <div className="tsg-shell tsg-hero-inner">
            <div className="tsg-hero-copy">
              <div className="tsg-eyebrow-hero">
                <span className="tsg-eyebrow-line" aria-hidden="true" />
                {hero.label}
              </div>
              <h1>
                {hero.title}
                <br />
                <span>{hero.accent}</span>
              </h1>
              <p className="tsg-hero-lead">{hero.summary}</p>
              <div className="tsg-hero-actions">
                <Link className="tsg-btn tsg-btn-yellow" href={inquiryHref}>
                  {hero.ctaLabel || messages.startProject}
                  <ArrowRight size={18} />
                </Link>
                <a
                  className="tsg-btn tsg-btn-whatsapp"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon size={18} />
                  {quickContact?.whatsappCta ||
                    (isAr ? "تحدث معنا على واتساب" : "Chat on WhatsApp")}
                </a>
                <a className="tsg-btn tsg-btn-ghost" href="#quick-callback">
                  {quickContact?.callbackOption ||
                    (isAr ? "اطلب مكالمة سريعة" : "Request a Callback")}
                </a>
              </div>

              {!!hero.items?.length && (
                <div className="tsg-hero-proof">
                  {hero.items.map((item) => {
                    const [title, detail] = item.split("|");
                    return (
                      <div className="tsg-proof-item" key={item}>
                        <strong>{title}</strong>
                        <span>{detail}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interactive 3D Floating Mascot Stage */}
            <div className="tsg-hero-stage" data-depth-3d>
              <TiltCard3D className="tsg-mascot-stage" maxTilt={11}>
                <div className="tsg-stage-ring" aria-hidden="true" />
                <div className="tsg-stage-sheen" aria-hidden="true" />

                <div className="tsg-floating-chip is-top">
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{heroChips.top}</span>
                </div>

                <div className="tsg-mascot-float">
                  <Image
                    src="/assets/tsg-mascot.png"
                    alt={messages.mascotAlt}
                    width={420}
                    height={560}
                    priority
                    className="tsg-mascot-img"
                  />
                </div>

                <div className="tsg-floating-chip is-bottom">
                  <span className="tsg-chip-dot" aria-hidden="true" />
                  <span>{heroChips.bottom}</span>
                </div>
              </TiltCard3D>
            </div>
          </div>
        </section>
      )}

      {/* 2. Infinite Brands We Worked With Bar */}
      <BrandMarquee
        locale={locale}
        brands={brands}
        labels={staticSite?.brandsBar}
        inquiryHref={inquiryHref}
      />

      {/* 3. Plain-English Manifesto Band (Signature Beanie Yellow) */}
      {statement && (
        <section className="tsg-statement" id="about">
          <div className="tsg-shell tsg-statement-inner" data-reveal>
            <p className="tsg-eyebrow-dark">{statement.label}</p>
            <h2>
              {statement.title}
              <br />
              <span>{statement.accent}</span>
            </h2>
            <p className="tsg-statement-body">{statement.summary}</p>
          </div>
        </section>
      )}

      {/* 4. What We Build — 3D Tactile Service Cards */}
      {!!servicesList.length && (
        <section className="tsg-section tsg-services" id="services" data-reveal>
          <div className="tsg-shell">
            {servicesIntro && (
              <div className="tsg-section-head">
                <div>
                  <p className="tsg-eyebrow-blue">{servicesIntro.label}</p>
                  <h2>
                    {servicesIntro.title}
                    <br />
                    <span>{servicesIntro.accent}</span>
                  </h2>
                </div>
                <p className="tsg-section-intro">{servicesIntro.summary}</p>
              </div>
            )}

            <div className="tsg-service-grid" data-depth-3d>
              {servicesList.map((service, index) => {
                const Icon = serviceIcons[service.iconKey] || Sparkles;
                return (
                  <TiltCard3D
                    as="article"
                    className="tsg-service-card"
                    maxTilt={7}
                    key={service.id || index}
                    style={{ "--stagger": `${index * 70}ms` }}
                  >
                    <div className="tsg-card-sheen" aria-hidden="true" />
                    <div className="tsg-service-top">
                      <div className="tsg-service-icon">
                        <Icon size={22} />
                      </div>
                      <span className="tsg-service-num">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    {service.outcome && (
                      <span className="tsg-outcome-pill">{service.outcome}</span>
                    )}
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                    <div className="tsg-service-card-actions">
                      <Link className="tsg-card-link" href={inquiryHref}>
                        {service.ctaLabel || messages.explore}
                        <ArrowRight size={16} />
                      </Link>
                      <a
                        className="tsg-service-wa-btn"
                        href={buildWhatsAppUrl({
                          locale,
                          topic: service.title,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${quickContact?.whatsappShort || "WhatsApp"} — ${service.title}`}
                        title={quickContact?.whatsappCta || "WhatsApp"}
                      >
                        <WhatsAppIcon size={16} />
                      </a>
                    </div>
                  </TiltCard3D>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4b. Instant WhatsApp + Quick Callback Conversion Strip */}
      {quickContact && (
        <QuickCallbackBand locale={locale} text={quickContact} />
      )}

      {/* 5. Interactive 3D Process Journey ("What you do" vs "What we handle") */}
      {process && (
        <section className="tsg-section tsg-process" id="process" data-reveal>
          <div className="tsg-shell">
            <div className="tsg-section-head">
              <div>
                <p className="tsg-eyebrow-blue">{process.label}</p>
                <h2>
                  {process.title} <span>{process.accent}</span>
                </h2>
              </div>
              <p className="tsg-section-intro">{process.summary}</p>
            </div>

            <InteractiveProcess3D
              locale={locale}
              steps={process.items}
              meta={staticSite?.processMeta}
            />
          </div>
        </section>
      )}

      {/* 6. Selected Projects Showcase (only rendered when published projects exist) */}
      <PublicProjects
        locale={locale}
        messages={projectMessages}
        initialProjects={initialProjects}
      />

      {/* 7. Product Innovation 3D Seal Showcase */}
      {productsIntro && (
        <section className="tsg-products" id="products" data-reveal data-depth-3d>
          <div className="tsg-shell">
            <div className="tsg-product-banner">
              <div className="tsg-product-copy">
                <p className="tsg-eyebrow-yellow">{productsIntro.label}</p>
                <h2>
                  {productsIntro.title}
                  <br />
                  <span>{productsIntro.accent}</span>
                </h2>
                <p>{productsIntro.summary}</p>
                <Link className="tsg-btn tsg-btn-white" href={inquiryHref}>
                  {productsIntro.ctaLabel}
                  <ArrowRight size={18} />
                </Link>
              </div>

              <div className="tsg-product-visual">
                <span className="tsg-seal-pill is-a" aria-hidden="true">
                  {staticSite?.products?.build || "BUILD"}
                </span>
                <div className="tsg-seal-3d">
                  <Image
                    src="/assets/tsg-seal.png"
                    alt={messages.sealAlt}
                    width={310}
                    height={310}
                    className="tsg-seal-img"
                  />
                </div>
                <span className="tsg-seal-pill is-b" aria-hidden="true">
                  {staticSite?.products?.innovate || "INNOVATE"}
                </span>
              </div>
            </div>

            {!!products.length && (
              <div className="tsg-product-grid">
                {products.map((product) => (
                  <TiltCard3D as="article" className="tsg-product-card" key={product.id}>
                    <h3>{product.title}</h3>
                    <p>{product.summary}</p>
                  </TiltCard3D>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 8. Why The Software Guys — Electric Blue Split Section */}
      {why && (
        <section className="tsg-why" id="why">
          <div className="tsg-why-grid-bg" aria-hidden="true" />
          <div className="tsg-shell tsg-why-inner" data-reveal>
            <div className="tsg-why-copy">
              <p className="tsg-eyebrow-yellow">{why.label}</p>
              <h2>
                {why.title}
                <br />
                <span>{why.accent}</span>
              </h2>
              <p className="tsg-why-lead">{why.summary}</p>
              <Link className="tsg-btn tsg-btn-yellow" href={inquiryHref}>
                {why.ctaLabel}
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="tsg-reasons-list">
              {why.items?.map((reason, index) => (
                <div className="tsg-reason-row" key={reason}>
                  <span className="tsg-reason-num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p>{reason}</p>
                  <span className="tsg-reason-check" aria-hidden="true">
                    <Check size={16} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Straight Answers FAQ */}
      {faq && (
        <section className="tsg-section tsg-faq" id="faq" data-reveal>
          <div className="tsg-shell tsg-faq-grid">
            <div className="tsg-faq-intro">
              <p className="tsg-eyebrow-blue">{faq.label}</p>
              <h2>
                {faq.title}
                <br />
                <span>{faq.accent}</span>
              </h2>
            </div>

            <div className="tsg-faq-list">
              {faq.items?.map((item, idx) => (
                <details
                  className="tsg-faq-item"
                  key={item.q || idx}
                  open={idx === 0}
                >
                  <summary className="tsg-faq-summary">
                    <span>{item.q}</span>
                    <span className="tsg-faq-plus" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="tsg-faq-answer">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. Tactile Contact CTA Box with Mascot Cameo */}
      {contact && (
        <section className="tsg-contact" id="contact" data-reveal data-depth-3d>
          <div className="tsg-shell">
            <div className="tsg-contact-box">
              <div className="tsg-contact-glow" aria-hidden="true" />
              <div className="tsg-contact-left">
                <p className="tsg-eyebrow-yellow">{contact.label}</p>
                <h2>
                  {contact.title}
                  <br />
                  <span>{contact.accent}</span>
                </h2>
              </div>
              <div className="tsg-contact-right">
                <p>{contact.summary}</p>
                <div className="tsg-contact-action-row">
                  <div className="tsg-contact-cta-group">
                    <Link className="tsg-btn tsg-btn-yellow" href={inquiryHref}>
                      {contact.ctaLabel}
                      <ArrowRight size={18} />
                    </Link>
                    <a
                      className="tsg-btn tsg-btn-whatsapp"
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <WhatsAppIcon size={18} />
                      {quickContact?.whatsappCta ||
                        (isAr ? "تحدث معنا على واتساب" : "Chat on WhatsApp")}
                    </a>
                  </div>
                  <div className="tsg-contact-mascot" aria-hidden="true">
                    <Image
                      src="/assets/tsg-mascot.png"
                      alt=""
                      width={78}
                      height={104}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <Footer
        locale={locale}
        footer={footer}
        navigation={navigation}
        messages={messages}
      />
    </main>
  );
}
