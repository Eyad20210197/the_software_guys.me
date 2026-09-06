import Link from "next/link";

export default function AuthFrame({ locale, dictionary, children }) {
  const otherLocale = locale === "ar" ? "en" : "ar";
  return (
    <main className="auth-page">
      <header className="auth-header">
        <Link className="auth-wordmark" href={`/${locale}`}>THE SOFTWARE<br />GUYS</Link>
        <Link className="language-switch" href={`/${otherLocale}/staff/sign-in`}>{dictionary.languageName}</Link>
      </header>
      <section className="auth-panel">
        <div className="auth-brand-panel" aria-hidden="true">
          <span className="auth-grid" />
          <p>BUILD<br /><em>SMARTER.</em></p>
        </div>
        <div className="auth-form-panel">{children}</div>
      </section>
    </main>
  );
}
