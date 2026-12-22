import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import Footer from "./Footer.jsx";

export default function MarketingPage({ locale, page, related = [] }) {
  const rtl = locale === "ar";
  const Arrow = rtl ? ArrowLeft : ArrowRight;

  return (
    <div className="tsg-subpage-wrap">
      <header className="tsg-subpage-header">
        <div className="tsg-shell tsg-subpage-header-inner">
          <Link href={`/${locale}`} aria-label={rtl ? "الرئيسية" : "Home"}>
            <BrandLogo variant="dark" compact />
          </Link>
          <nav className="tsg-subpage-nav">
            <Link className="tsg-subpage-back" href={`/${locale}`}>
              <ArrowLeft size={16} />
              <span>{rtl ? "الرئيسية" : "Home"}</span>
            </Link>
            <Link
              className="tsg-lang-pill is-light-surface"
              href={`/${rtl ? "en" : "ar"}/${page.key}`}
            >
              {rtl ? "EN" : "العربية"}
            </Link>
          </nav>
        </div>
      </header>

      <main className="tsg-shell tsg-content-article">
        {page.label && <p className="tsg-eyebrow-blue">{page.label}</p>}
        <h1>
          {page.title}
          {page.accent && (
            <>
              <br />
              <span>{page.accent}</span>
            </>
          )}
        </h1>
        {page.summary && <p className="marketing-page-lead">{page.summary}</p>}
        {page.body && <div className="marketing-page-body">{page.body}</div>}
        {!!page.items.length && (
          <ul className="tsg-content-list">
            {page.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        {!!related.length && (
          <div className="marketing-related">
            {related.map((item) => (
              <section key={item.id}>
                <h2>{item.title}</h2>
                <p>{item.summary}</p>
              </section>
            ))}
          </div>
        )}
        {page.ctaLabel && (
          <div className="tsg-content-cta-wrap">
            <Link
              className="tsg-btn tsg-btn-blue"
              href={`/${locale}/start-project`}
            >
              {page.ctaLabel}
              <Arrow size={18} />
            </Link>
          </div>
        )}
      </main>

      <Footer locale={locale} />
    </div>
  );
}
