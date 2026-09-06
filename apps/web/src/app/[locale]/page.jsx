"use client";

import Image from "next/image";
import Link from "next/link";
import { use } from "react";
import {
  ArrowRight,
  Check,
  Code2,
  Database,
  Layers3,
  Menu,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { getDictionary } from "../i18n.js";
import PublicProjects from "../../components/projects/PublicProjects.jsx";

const serviceIcons = [Code2, Smartphone, Database, Layers3];

export default function Home({ params }) {
  const { locale } = use(params);
  const content = getDictionary(locale).publicSite;
  const otherLocale = locale === "ar" ? "en" : "ar";
  const inquiryHref = `/${locale}/start-project`;
  const [open, setOpen] = useState(false);
  return (
    <main>
      <nav className="nav">
        <div className="nav-inner">
          <a
            className="wordmark"
            href="#top"
            aria-label="The Software Guys home"
          >
            THE SOFTWARE
            <br />
            GUYS
          </a>
          <div className={`nav-links ${open ? "open" : ""}`}>
            <a href="#about" onClick={() => setOpen(false)}>
              {content.nav.about}
            </a>
            <a href="#services" onClick={() => setOpen(false)}>
              {content.nav.services}
            </a>
            <a href="#work" onClick={() => setOpen(false)}>
              {content.nav.work}
            </a>
            <a href="#products" onClick={() => setOpen(false)}>
              {content.nav.products}
            </a>
            <a href="#contact" onClick={() => setOpen(false)}>
              {content.nav.contact}
            </a>
          </div>
          <div className="nav-actions">
            <Link className="nav-language" href={`/${otherLocale}`}>
              {otherLocale.toUpperCase()}
            </Link>
            <Link className="nav-cta" href={inquiryHref}>
              {content.nav.cta} <ArrowRight size={17} />
            </Link>
            <button
              className="menu"
              onClick={() => setOpen(!open)}
              aria-label={content.nav.menu}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </nav>

      <section className="hero" id="top">
        <div className="grid-bg" />
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <span /> {content.hero.eyebrow}
            </div>
            <h1>
              {content.hero.title}
              <br />
              <span>{content.hero.accent}</span>
            </h1>
            <p className="hero-lead">{content.hero.lead}</p>
            <div className="actions">
              <Link className="button primary" href={inquiryHref}>
                {content.hero.primary} <ArrowRight size={18} />
              </Link>
              <a className="button ghost" href="#work">
                {content.hero.secondary}
              </a>
            </div>
            <div className="hero-proof">
              {content.hero.proof.map(([title, detail]) => (
                <div key={title}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="hero-art">
            <div className="orb orb-a" />
            <div className="orb orb-b" />
            <div className="mascot-card">
              <Image
                src="/assets/mascot.png"
                alt="The Software Guys mascot"
                width={560}
                height={565}
                priority
              />
              <div className="mascot-tag">
                <Sparkles size={16} /> {content.hero.ready}
              </div>
            </div>
            <div className="code-chip">
              &lt;{content.hero.idea} /&gt; <ArrowRight size={14} />{" "}
              {content.hero.reality}
            </div>
          </div>
        </div>
      </section>

      <section className="statement" id="about">
        <div className="section-inner statement-inner">
          <p className="mini">{content.statement.label}</p>
          <h2>
            {content.statement.title}
            <br />
            <span>{content.statement.accent}</span>
          </h2>
          <p>{content.statement.text}</p>
        </div>
      </section>

      <section className="services" id="services">
        <div className="section-inner">
          <div className="section-head">
            <div>
              <p className="mini">{content.services.label}</p>
              <h2>
                {content.services.title}
                <br />
                <span>{content.services.accent}</span>
              </h2>
            </div>
            <p>{content.services.intro}</p>
          </div>
          <div className="service-grid">
            {content.services.cards.map(({ title, text, slug }, index) => {
              const Icon = serviceIcons[index];
              return (
                <article className="service-card" key={slug}>
                  <div className="service-number">0{index + 1}</div>
                  <div className="icon">
                    <Icon size={23} />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <Link href={inquiryHref}>
                    {content.services.explore} <ArrowRight size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <PublicProjects
        locale={locale}
        messages={getDictionary(locale).projects}
      />

      <section className="why" id="why">
        <div className="section-inner why-grid">
          <div>
            <p className="mini">{content.why.label}</p>
            <h2>
              {content.why.title}
              <br />
              <span>{content.why.accent}</span>
              <br />
              {content.why.ending}
            </h2>
            <p className="body-copy">{content.why.text}</p>
            <Link className="text-link" href={inquiryHref}>
              {content.why.cta} <ArrowRight size={18} />
            </Link>
          </div>
          <div className="reasons">
            {content.why.reasons.map((reason, index) => (
              <div className="reason" key={reason}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{reason}</p>
                <Check size={18} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="process">
        <div className="section-inner">
          <div className="section-head process-head">
            <div>
              <p className="mini">{content.process.label}</p>
              <h2>
                {content.process.title} <span>{content.process.accent}</span>
                <br />
                {content.process.ending}
              </h2>
            </div>
            <p>{content.process.text}</p>
          </div>
          <div className="steps">
            {content.process.steps.map((step, index) => (
              <div className="step" key={step}>
                <span>0{index + 1}</span>
                <h3>{step}</h3>
                {index < 5 && <ArrowRight className="step-arrow" size={20} />}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="products" id="products">
        <div className="section-inner product-banner">
          <div>
            <p className="mini">{content.products.label}</p>
            <h2>
              {content.products.title}
              <br />
              <span>{content.products.accent}</span>
            </h2>
            <p>{content.products.text}</p>
            <Link className="button light" href={inquiryHref}>
              {content.products.cta} <ArrowRight size={18} />
            </Link>
          </div>
          <div className="product-visual">
            <div className="floating-pill">{content.products.build}</div>
            <Image
              src="/assets/tsg-seal.png"
              alt="The Software Guys seal"
              width={330}
              height={330}
            />
            <div className="floating-pill pill-bottom">
              {content.products.innovate}
            </div>
          </div>
        </div>
      </section>

      <section className="contact" id="contact">
        <div className="section-inner contact-box">
          <div>
            <p className="mini">{content.contact.label}</p>
            <h2>
              {content.contact.title}
              <br />
              <span>{content.contact.accent}</span>
            </h2>
          </div>
          <div>
            <p>{content.contact.text}</p>
            <Link className="button primary" href={inquiryHref}>
              {content.contact.cta} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <footer>
        <div className="section-inner footer-inner">
          <div>
            <a className="wordmark footer-mark" href="#top">
              THE SOFTWARE
              <br />
              GUYS
            </a>
            <p>{content.footer.text}</p>
          </div>
          <div className="footer-links">
            <a href="#about">{content.nav.about}</a>
            <a href="#services">{content.nav.services}</a>
            <a href="#work">{content.nav.work}</a>
            <a href="#products">{content.nav.products}</a>
            <a href="#contact">{content.nav.contact}</a>
          </div>
          <p className="copyright">{content.footer.copyright}</p>
        </div>
      </footer>
    </main>
  );
}
