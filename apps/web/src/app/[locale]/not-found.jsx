import Link from "next/link";

export default function NotFound() {
  return <main className="public-state-page"><p className="mini">404</p><h1>Page not found<br /><span>الصفحة غير موجودة</span></h1><p>The requested content is unavailable or has not been published.<br />المحتوى المطلوب غير متاح أو لم يتم نشره.</p><Link className="button primary" href="/">Return home · العودة للرئيسية</Link></main>;
}

