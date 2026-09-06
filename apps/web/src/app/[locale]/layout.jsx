import "../globals.css";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "../i18n.js";
import AnalyticsTracker from "../../components/AnalyticsTracker.jsx";

const legacyMetadata = {
  title: "The Software Guys — Faster. Smarter. Software.",
  description: "We turn your idea into real software — faster and smarter.",
  icons: {
    icon: "/mascott.png",
    shortcut: "/mascott.png",
    apple: "/mascott.png",
  },
};

export async function generateMetadata({ params }) {
  const { locale } = await params;
  if (!isLocale(locale)) return legacyMetadata;
  const dictionary = getDictionary(locale);
  return { 
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"), 
    title: dictionary.metadata.title, 
    description: dictionary.metadata.description,
    icons: {
      icon: "/mascott.png",
      shortcut: "/mascott.png",
      apple: "/mascott.png",
    },
  };
}

export function generateStaticParams() {
  return [{ locale: "ar" }, { locale: "en" }];
}

export default async function RootLayout({ children, params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}><body><AnalyticsTracker locale={locale} />{children}</body></html>;
}
