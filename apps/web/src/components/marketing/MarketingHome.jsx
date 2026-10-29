"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Code2, Database, Layers3, Menu, Smartphone, X } from "lucide-react";
import { useState } from "react";
import PublicProjects from "../projects/PublicProjects.jsx";
import Footer from "./Footer.jsx";

const serviceIcons = {
  "web-applications": Code2,
  "mobile-applications": Smartphone,
  "business-systems": Database,
  "custom-software": Layers3,
  code: Code2,
  mobile: Smartphone,
  database: Database,
  layers: Layers3,
};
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
}) {
  const [open, setOpen] = useState(false);
  const otherLocale = locale === "ar" ? "en" : "ar";
  const inquiryHref = `/${locale}/start-project`;
  const { sections = {}, services = [], products = [], navigation: dynamicNavigation = [] } = content;
  const isAr = locale === "ar";

  // 1. Static navigation fallback ensuring the navbar always renders
  const defaultNav = [
    { id: "about", title: staticSite?.nav?.about || (isAr ? "من نحن" : "About"), href: "/#about" },
    { id: "services", title: staticSite?.nav?.services || (isAr ? "خدماتنا" : "Services"), href: "/#services" },
    { id: "work", title: isAr ? "أعمالنا" : "Work", href: "/#work" },
    { id: "products", title: staticSite?.nav?.products || (isAr ? "منتجاتنا" : "Products"), href: "/#products" },
    { id: "faq", title: isAr ? "الأسئلة الشائعة" : "FAQ", href: "/#faq" },
    { id: "contact", title: staticSite?.nav?.contact || (isAr ? "تواصل معنا" : "Contact"), href: "/#contact" },
  ];
  const navigation = dynamicNavigation.length ? dynamicNavigation : defaultNav;

  // 2. Static section fallbacks ensuring the page is never blank
  const hero = sections.hero || {
    label: staticSite?.hero?.eyebrow || (isAr ? "حلول برمجية بلا تعقيد" : "Software solutions, without the complexity"),
    title: staticSite?.hero?.title || (isAr ? "فكرتك." : "Your idea."),
    accent: staticSite?.hero?.accent || (isAr ? "برمجياتنا." : "Our software."),
    summary: staticSite?.hero?.lead || (isAr ? "نحوّل الأفكار إلى أنظمة رقمية قوية تساعد الشركات على توفير الوقت والنمو والعمل بذكاء." : "We turn ideas into powerful digital systems that help businesses save time, grow faster, and work smarter."),
    ctaLabel: staticSite?.hero?.primary || messages.startProject,
    items: staticSite?.hero?.proof?.map(([k, v]) => `${k}|${v}`) || [],
  };

  const statement = sections.statement || {
    label: staticSite?.statement?.label || "THE SOFTWARE GUYS",
    title: staticSite?.statement?.title || (isAr ? "لا تحتاج أن تتحدث بلغة التقنية." : "You don't need to speak tech."),
    accent: staticSite?.statement?.accent || (isAr ? "فقط احكِ لنا فكرتك." : "Just tell us the idea."),
    summary: staticSite?.statement?.text || (isAr ? "نستمع إلى العمل وراء الفكرة، ونطوّرها عند الحاجة، ونبسّط التقنية، ثم نبني حلاً يحقق قيمة حقيقية." : "We listen to the business behind the idea, challenge it when needed, simplify the technology, and build a solution that creates real value."),
  };

  const servicesIntro = sections["services-intro"] || {
    label: staticSite?.services?.label || (isAr ? "ماذا نبني" : "What we build"),
    title: staticSite?.services?.title || (isAr ? "مهما كان ما يحتاجه عملك،" : "Whatever your business needs,"),
    accent: staticSite?.services?.accent || (isAr ? "نحن نبنيه." : "we build it."),
    summary: staticSite?.services?.intro || (isAr ? "من منتج رقمي متخصص إلى منظومة أعمال متكاملة، مهمتنا أن نحوّل رؤيتك إلى واقع." : "From a focused digital product to a complete business ecosystem, our job is to turn your vision into something real."),
  };

  const servicesList = services.length
    ? services
    : (staticSite?.services?.cards?.map((card, i) => ({
        id: card.slug || String(i),
        iconKey: card.slug,
        title: card.title,
        summary: card.text,
        ctaLabel: staticSite?.services?.explore || messages.explore,
      })) || []);

  const why = sections.why || {
    label: staticSite?.why?.label || (isAr ? "لماذا The Software Guys؟" : "Why The Software Guys?"),
    title: staticSite?.why?.title || (isAr ? "نحن لا ننفذ الأفكار فقط." : "We don't just"),
    accent: staticSite?.why?.accent
      ? `${staticSite.why.accent} ${staticSite.why.ending || ""}`.trim()
      : (isAr ? "بل نطوّرها." : "execute ideas. We enhance them."),
    summary: staticSite?.why?.text || (isAr ? "علامتنا مبنية على الفهم العميق للفكرة، والسرعة، والسعر العادل، والتصميم الحديث، والوعي الحقيقي بالأعمال." : "Our brand is built around deep idea understanding, speed, fair pricing, modern design and real business awareness."),
    ctaLabel: staticSite?.why?.cta || (isAr ? "ابدأ محادثة" : "Start a conversation"),
    items: staticSite?.why?.reasons || [],
  };

  const process = sections.process || {
    label: staticSite?.process?.label || (isAr ? "كيف نعمل" : "How we work"),
    title: staticSite?.process?.title
      ? `${staticSite.process.title} ${staticSite.process.accent || ""}`.trim()
      : (isAr ? "من الفكرة" : "From idea"),
    accent: staticSite?.process?.accent || staticSite?.process?.ending || (isAr ? "إلى الواقع." : "to reality."),
    summary: staticSite?.process?.text || (isAr ? "بلا مصطلحات تقنية معقدة، وبلا اختفاء بعد التسليم؛ فقط طريق واضح من أول محادثة إلى منتج يعمل." : "No technical jargon. No disappearing after delivery. Just a clear path from the first conversation to a working product."),
    items: staticSite?.process?.steps || [],
  };

  const productsIntro = sections["products-intro"] || {
    label: staticSite?.products?.label || (isAr ? "ابتكار المنتجات" : "Product innovation"),
    title: staticSite?.products?.title || (isAr ? "نحن لا نبني" : "We don't only build"),
    accent: staticSite?.products?.accent || (isAr ? "للعملاء فقط." : "for clients."),
    summary: staticSite?.products?.text || (isAr ? "نبتكر أيضاً أفكارنا البرمجية ومنتجاتنا الرقمية المبنية حول مشكلات وفرص حقيقية في السوق." : "We create our own software ideas and digital products too — built around real market problems and opportunities."),
    ctaLabel: staticSite?.products?.cta || (isAr ? "اكتشف منتجاتنا" : "Explore our products"),
  };

  const contact = sections.contact || {
    label: staticSite?.contact?.label || (isAr ? "لديك فكرة؟" : "Have an idea?"),
    title: staticSite?.contact?.title || (isAr ? "دعنا نبني" : "Let's build"),
    accent: staticSite?.contact?.accent || (isAr ? "شيئاً حقيقياً." : "something real."),
    summary: staticSite?.contact?.text || (isAr ? "أخبرنا بما تريد بناءه، وسنساعدك على تحويل الفكرة إلى حل برمجي واضح وعملي." : "Tell us what you're trying to build. We'll help turn the idea into a clear, practical software solution."),
    ctaLabel: staticSite?.contact?.cta || (isAr ? "تحدث مع The Software Guys" : "Talk to The Software Guys"),
  };

  const footer = sections.footer || {
    title: staticSite?.footer?.text,
    summary: staticSite?.footer?.copyright,
  };

  const faq = faqMessages || staticSite?.faq;

  return (
    <main>
      <nav className="nav" aria-label={messages.primaryNavigation}>
        <div className="nav-inner">
          <a className="wordmark" href="#top" aria-label={messages.home}>
            THE SOFTWARE
            <br />
            GUYS
          </a>
          <div className={`nav-links ${open ? "open" : ""}`}>
            {navigation.map((item) => (
              <Link href={localHref(item.href, locale)} onClick={() => setOpen(false)} key={item.id}>
                {item.title}
              </Link>
            ))}
          </div>
          <div className="nav-actions">
            <Link className="nav-language" href={`/${otherLocale}`}>
              {otherLocale.toUpperCase()}
            </Link>
            <Link className="nav-cta" href={inquiryHref}>
              {hero?.ctaLabel || messages.startProject} <ArrowRight size={17} />
            </Link>
            <button
              className="menu"
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={messages.menu}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </nav>

      {/* 1. Hero & primary CTA */}
      {hero && (
        <section className="hero" id="top">
          <div className="grid-bg" />
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow">
                <span />
                {hero.label}
              </div>
              <h1>
                {hero.title}
                <br />
                <span>{hero.accent}</span>
              </h1>
              <p className="hero-lead">{hero.summary}</p>
              <div className="actions">
                <Link className="button primary" href={inquiryHref}>
                  {hero.ctaLabel} <ArrowRight size={18} />
                </Link>
                <a className="button ghost" href="#work">
                  {messages.seeWork}
                </a>
              </div>
              {!!hero.items?.length && (
                <div className="hero-proof">
                  {hero.items.map((item) => {
                    const [title, detail] = item.split("|");
                    return (
                      <div key={item}>
                        <strong>{title}</strong>
                        <span>{detail}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="hero-art">
              <div className="orb orb-a" />
              <div className="orb orb-b" />
              <div className="mascot-card">
                <Image
                  src="/assets/mascot.png"
                  alt={messages.mascotAlt}
                  width={560}
                  height={565}
                  priority
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2 & 3. Business Problems We Solve / Statement */}
      {statement && (
        <section className="statement scroll-reveal" id="about">
          <div className="section-inner statement-inner">
            <p className="mini">{statement.label}</p>
            <h2>
              {statement.title}
              <br />
              <span>{statement.accent}</span>
            </h2>
            <p>{statement.summary}</p>
          </div>
        </section>
      )}

      {/* 4. Services and Capabilities */}
      {!!servicesList.length && (
        <section className="services scroll-reveal" id="services">
          <div className="section-inner">
            {servicesIntro && (
              <div className="section-head">
                <div>
                  <p className="mini">{servicesIntro.label}</p>
                  <h2>
                    {servicesIntro.title}
                    <br />
                    <span>{servicesIntro.accent}</span>
                  </h2>
                </div>
                <p>{servicesIntro.summary}</p>
              </div>
            )}
            <div className="service-grid">
              {servicesList.map((service, index) => {
                const Icon = serviceIcons[service.iconKey] || Layers3;
                return (
                  <article className="service-card" key={service.id || index}>
                    <div className="service-number">{String(index + 1).padStart(2, "0")}</div>
                    <div className="icon">
                      <Icon size={23} />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                    <Link href={inquiryHref}>
                      {service.ctaLabel || messages.explore} <ArrowRight size={16} />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. Development Approach & Delivery Process */}
      {process && (
        <section className="process scroll-reveal">
          <div className="section-inner">
            <div className="section-head process-head">
              <div>
                <p className="mini">{process.label}</p>
                <h2>
                  {process.title} <span>{process.accent}</span>
                </h2>
              </div>
              <p>{process.summary}</p>
            </div>
            <div className="steps">
              {process.items?.map((step, index) => (
                <div className="step" key={step}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <h3>{step}</h3>
                  {index < process.items.length - 1 && (
                    <ArrowRight className="step-arrow" size={20} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Dynamic Offers & Future Offerings */}
      {productsIntro && (
        <section className="products scroll-reveal" id="products">
          <div className="section-inner product-banner">
            <div>
              <p className="mini">{productsIntro.label}</p>
              <h2>
                {productsIntro.title}
                <br />
                <span>{productsIntro.accent}</span>
              </h2>
              <p>{productsIntro.summary}</p>
              <Link className="button light" href={inquiryHref}>
                {productsIntro.ctaLabel} <ArrowRight size={18} />
              </Link>
            </div>
            <div className="product-visual">
              <Image src="/assets/tsg-seal.png" alt={messages.sealAlt} width={330} height={330} />
            </div>
          </div>
          {!!products.length && (
            <div className="section-inner public-product-list">
              {products.map((product) => (
                <article key={product.id}>
                  <h3>{product.title}</h3>
                  <p>{product.summary}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 7. Selected Projects Showcase */}
      <PublicProjects
        locale={locale}
        messages={projectMessages}
        initialProjects={initialProjects}
      />

      {/* 8. Differentiators & Working Principles */}
      {why && (
        <section className="why scroll-reveal" id="why">
          <div className="section-inner why-grid">
            <div>
              <p className="mini">{why.label}</p>
              <h2>
                {why.title}
                <br />
                <span>{why.accent}</span>
              </h2>
              <p className="body-copy">{why.summary}</p>
              <Link className="text-link" href={inquiryHref}>
                {why.ctaLabel} <ArrowRight size={18} />
              </Link>
            </div>
            <div className="reasons">
              {why.items?.map((reason, index) => (
                <div className="reason" key={reason}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <p>{reason}</p>
                  <Check size={18} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Frequently Asked Questions (FAQ) */}
      {faq && (
        <section className="faq-section scroll-reveal" id="faq">
          <div className="section-inner faq-grid">
            <div>
              <p className="mini">{faq.label}</p>
              <h2>
                {faq.title}
                <br />
                <span>{faq.accent}</span>
              </h2>
            </div>
            <div className="faq-list">
              {faq.items?.map((item, idx) => (
                <details className="faq-item" key={idx}>
                  <summary className="faq-summary">
                    <span>{item.q}</span>
                    <span className="faq-icon" aria-hidden="true">+</span>
                  </summary>
                  <p className="faq-answer">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. Contact CTA & Footer */}
      {contact && (
        <section className="contact scroll-reveal" id="contact">
          <div className="section-inner contact-box">
            <div>
              <p className="mini">{contact.label}</p>
              <h2>
                {contact.title}
                <br />
                <span>{contact.accent}</span>
              </h2>
            </div>
            <div>
              <p>{contact.summary}</p>
              <Link className="button primary" href={inquiryHref}>
                {contact.ctaLabel} <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      <Footer locale={locale} footer={footer} navigation={navigation} messages={messages} />
    </main>
  );
}
