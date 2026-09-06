import MarketingHome from "../../components/marketing/MarketingHome.jsx";
import { getHomeContent } from "../../lib/public-content.js";
import { getDictionary } from "../i18n.js";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  try {
    const content = await getHomeContent(locale);
    const hero = content.sections?.hero;
    const title = hero?.seoTitle || dictionary.metadata.title;
    const description = hero?.seoDescription || hero?.summary || dictionary.metadata.description;
    return {
      title,
      description,
      alternates: { canonical: `/${locale}`, languages: { ar: "/ar", en: "/en" } },
      openGraph: { title, description, locale: locale === "ar" ? "ar_EG" : "en_US", type: "website" },
    };
  } catch {
    return { title: dictionary.metadata.title, description: dictionary.metadata.description };
  }
}

export default async function Home({ params }) {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  const content = await getHomeContent(locale);
  const messages = locale === "ar"
    ? {
        primaryNavigation: "التنقل الرئيسي",
        home: "الصفحة الرئيسية",
        menu: "فتح أو إغلاق القائمة",
        startProject: "ابدأ مشروعك",
        seeWork: "شاهد أعمالنا",
        explore: "اكتشف المزيد",
        mascotAlt: "شخصية The Software Guys",
        sealAlt: "شعار The Software Guys",
        navigationTitle: dictionary.marketing.footer.navigation,
        contactTitle: dictionary.marketing.footer.contact,
        emailUs: dictionary.marketing.footer.emailUs,
        notAvailable: dictionary.marketing.footer.notAvailable,
      }
    : {
        primaryNavigation: "Primary navigation",
        home: "Home",
        menu: "Open or close menu",
        startProject: "Start a project",
        seeWork: "See our work",
        explore: "Explore",
        mascotAlt: "The Software Guys mascot",
        sealAlt: "The Software Guys seal",
        navigationTitle: dictionary.marketing.footer.navigation,
        contactTitle: dictionary.marketing.footer.contact,
        emailUs: dictionary.marketing.footer.emailUs,
        notAvailable: dictionary.marketing.footer.notAvailable,
      };
  const organization = { "@context": "https://schema.org", "@type": "Organization", name: "The Software Guys", url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001" };
  return <>
    <MarketingHome locale={locale} content={content} messages={messages} projectMessages={dictionary.projects} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replaceAll("<", "\\u003c") }} />
  </>;
}
