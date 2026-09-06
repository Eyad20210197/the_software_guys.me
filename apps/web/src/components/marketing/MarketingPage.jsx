import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function MarketingPage({ locale, page, related = [] }) {
  const rtl = locale === "ar";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return <main className="marketing-page">
    <header className="marketing-page-header"><Link className="wordmark" href={`/${locale}`}>THE SOFTWARE<br />GUYS</Link><nav><Link href={`/${locale}`}>{rtl ? "الرئيسية" : "Home"}</Link><Link href={`/${rtl ? "en" : "ar"}/${page.key}`}>{rtl ? "EN" : "AR"}</Link></nav></header>
    <article className="marketing-page-article">
      {page.label && <p className="mini">{page.label}</p>}
      <h1>{page.title}{page.accent && <><br /><span>{page.accent}</span></>}</h1>
      {page.summary && <p className="marketing-page-lead">{page.summary}</p>}
      {page.body && <div className="marketing-page-body">{page.body}</div>}
      {!!page.items.length && <ul>{page.items.map((item) => <li key={item}>{item}</li>)}</ul>}
      {!!related.length && <div className="marketing-related">{related.map((item) => <section key={item.id}><h2>{item.title}</h2><p>{item.summary}</p></section>)}</div>}
      {page.ctaLabel && <Link className="button primary" href={`/${locale}/start-project`}>{page.ctaLabel}<Arrow size={18} /></Link>}
    </article>
  </main>;
}

