"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Code2, Database, Layers3, Menu, Smartphone, X } from "lucide-react";
import { useState } from "react";
import PublicProjects from "../projects/PublicProjects.jsx";

const serviceIcons = { code: Code2, mobile: Smartphone, database: Database, layers: Layers3 };
function localHref(href, locale) {
  if (!href) return `/${locale}`;
  if (href.startsWith("/#")) return `/${locale}${href.slice(1)}`;
  return href;
}

export default function MarketingHome({ locale, content, messages, projectMessages }) {
  const [open, setOpen] = useState(false);
  const otherLocale = locale === "ar" ? "en" : "ar";
  const inquiryHref = `/${locale}/start-project`;
  const { sections = {}, services = [], products = [], navigation = [] } = content;
  const hero = sections.hero;
  const statement = sections.statement;
  const servicesIntro = sections["services-intro"];
  const why = sections.why;
  const process = sections.process;
  const productsIntro = sections["products-intro"];
  const contact = sections.contact;
  const footer = sections.footer;

  return <main>
    <nav className="nav" aria-label={messages.primaryNavigation}><div className="nav-inner">
      <a className="wordmark" href="#top" aria-label={messages.home}>THE SOFTWARE<br />GUYS</a>
      <div className={`nav-links ${open ? "open" : ""}`}>{navigation.map((item) => <Link href={localHref(item.href, locale)} onClick={() => setOpen(false)} key={item.id}>{item.title}</Link>)}</div>
      <div className="nav-actions"><Link className="nav-language" href={`/${otherLocale}`}>{otherLocale.toUpperCase()}</Link><Link className="nav-cta" href={inquiryHref}>{hero?.ctaLabel || messages.startProject} <ArrowRight size={17} /></Link><button className="menu" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={messages.menu}>{open ? <X /> : <Menu />}</button></div>
    </div></nav>

    {hero && <section className="hero" id="top"><div className="grid-bg" /><div className="hero-inner"><div className="hero-copy"><div className="eyebrow"><span />{hero.label}</div><h1>{hero.title}<br /><span>{hero.accent}</span></h1><p className="hero-lead">{hero.summary}</p><div className="actions"><Link className="button primary" href={inquiryHref}>{hero.ctaLabel} <ArrowRight size={18} /></Link><a className="button ghost" href="#work">{messages.seeWork}</a></div>{!!hero.items.length && <div className="hero-proof">{hero.items.map((item) => { const [title, detail] = item.split("|"); return <div key={item}><strong>{title}</strong><span>{detail}</span></div>; })}</div>}</div><div className="hero-art"><div className="orb orb-a" /><div className="orb orb-b" /><div className="mascot-card"><Image src="/assets/mascot.png" alt={messages.mascotAlt} width={560} height={565} priority /></div></div></div></section>}

    {statement && <section className="statement" id="about"><div className="section-inner statement-inner"><p className="mini">{statement.label}</p><h2>{statement.title}<br /><span>{statement.accent}</span></h2><p>{statement.summary}</p></div></section>}

    {!!services.length && <section className="services" id="services"><div className="section-inner">{servicesIntro && <div className="section-head"><div><p className="mini">{servicesIntro.label}</p><h2>{servicesIntro.title}<br /><span>{servicesIntro.accent}</span></h2></div><p>{servicesIntro.summary}</p></div>}<div className="service-grid">{services.map((service, index) => { const Icon = serviceIcons[service.iconKey] || Layers3; return <article className="service-card" key={service.id}><div className="service-number">{String(index + 1).padStart(2, "0")}</div><div className="icon"><Icon size={23} /></div><h3>{service.title}</h3><p>{service.summary}</p><Link href={inquiryHref}>{service.ctaLabel || messages.explore} <ArrowRight size={16} /></Link></article>; })}</div></div></section>}

    <PublicProjects locale={locale} messages={projectMessages} />

    {why && <section className="why" id="why"><div className="section-inner why-grid"><div><p className="mini">{why.label}</p><h2>{why.title}<br /><span>{why.accent}</span></h2><p className="body-copy">{why.summary}</p><Link className="text-link" href={inquiryHref}>{why.ctaLabel} <ArrowRight size={18} /></Link></div><div className="reasons">{why.items.map((reason, index) => <div className="reason" key={reason}><span>{String(index + 1).padStart(2, "0")}</span><p>{reason}</p><Check size={18} /></div>)}</div></div></section>}

    {process && <section className="process"><div className="section-inner"><div className="section-head process-head"><div><p className="mini">{process.label}</p><h2>{process.title} <span>{process.accent}</span></h2></div><p>{process.summary}</p></div><div className="steps">{process.items.map((step, index) => <div className="step" key={step}><span>{String(index + 1).padStart(2, "0")}</span><h3>{step}</h3>{index < process.items.length - 1 && <ArrowRight className="step-arrow" size={20} />}</div>)}</div></div></section>}

    {productsIntro && <section className="products" id="products"><div className="section-inner product-banner"><div><p className="mini">{productsIntro.label}</p><h2>{productsIntro.title}<br /><span>{productsIntro.accent}</span></h2><p>{productsIntro.summary}</p><Link className="button light" href={`/${locale}/products`}>{productsIntro.ctaLabel} <ArrowRight size={18} /></Link></div><div className="product-visual"><Image src="/assets/tsg-seal.png" alt={messages.sealAlt} width={330} height={330} /></div></div>{!!products.length && <div className="section-inner public-product-list">{products.map((product) => <article key={product.id}><h3>{product.title}</h3><p>{product.summary}</p></article>)}</div>}</section>}

    {contact && <section className="contact" id="contact"><div className="section-inner contact-box"><div><p className="mini">{contact.label}</p><h2>{contact.title}<br /><span>{contact.accent}</span></h2></div><div><p>{contact.summary}</p><Link className="button primary" href={inquiryHref}>{contact.ctaLabel} <ArrowRight size={18} /></Link></div></div></section>}

    {footer && <footer><div className="section-inner footer-inner"><div><a className="wordmark footer-mark" href="#top">THE SOFTWARE<br />GUYS</a><p>{footer.title}</p></div><div className="footer-links">{navigation.map((item) => <Link href={localHref(item.href, locale)} key={item.id}>{item.title}</Link>)}</div><p className="copyright">{footer.summary}</p></div></footer>}
  </main>;
}
