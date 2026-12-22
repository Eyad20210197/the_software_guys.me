import MarketingHome from "../../components/marketing/MarketingHome.jsx";
import { resolveBrandMarqueeItems } from "../../lib/brands.js";
import { getDictionary } from "../i18n.js";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  const title = dictionary.metadata.title;
  const description = dictionary.metadata.description;
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", ar: "/ar" },
    },
    openGraph: {
      title,
      description,
      locale: locale === "ar" ? "ar_EG" : "en_US",
      type: "website",
    },
  };
}

export default async function Home({ params }) {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  const internalApiUrl =
    process.env.API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000";

  const [apiBrands, projects] = await Promise.all([
    fetch(`${internalApiUrl}/api/v1/brands`, {
      next: { revalidate: 30 },
    })
      .then((res) => (res.ok ? res.json() : { data: { brands: [] } }))
      .then((json) => json.data?.brands || [])
      .catch(() => []),
    fetch(`${internalApiUrl}/api/v1/projects?locale=${locale}`, {
      next: { revalidate: 60 },
    })
      .then((res) => (res.ok ? res.json() : { data: { projects: [] } }))
      .then((json) => json.data?.projects || [])
      .catch(() => []),
  ]);

  const brands = resolveBrandMarqueeItems({ apiBrands });

  const messages =
    locale === "ar"
      ? {
          primaryNavigation: "التنقل الرئيسي",
          home: "الصفحة الرئيسية",
          menu: "فتح أو إغلاق القائمة",
          startProject: "ابدأ مشروعك",
          seeWork: "شاهد كيف نعمل",
          explore: "اكتشف المزيد",
          mascotAlt: "شخصية The Software Guys",
          sealAlt: "شعار The Software Guys",
          navigationTitle: dictionary.publicSite?.footer?.navigation || "التنقل",
          contactTitle: dictionary.publicSite?.footer?.contact || "تواصل معنا",
          emailUs: dictionary.publicSite?.footer?.emailUs || "راسلنا عبر البريد",
          notAvailable:
            dictionary.publicSite?.footer?.notAvailable || "غير متاح حالياً",
        }
      : {
          primaryNavigation: "Primary navigation",
          home: "Home",
          menu: "Open or close menu",
          startProject: "Start a Project",
          seeWork: "How We Work",
          explore: "Discuss this service",
          mascotAlt: "The Software Guys mascot",
          sealAlt: "The Software Guys studio seal",
          navigationTitle:
            dictionary.publicSite?.footer?.navigation || "Navigation",
          contactTitle: dictionary.publicSite?.footer?.contact || "Contact",
          emailUs: dictionary.publicSite?.footer?.emailUs || "Email us",
          notAvailable:
            dictionary.publicSite?.footer?.notAvailable || "Coming soon",
        };

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "The Software Guys",
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  };

  return (
    <>
      <MarketingHome
        locale={locale}
        content={{}}
        staticSite={dictionary.publicSite}
        messages={messages}
        projectMessages={dictionary.projects}
        faqMessages={dictionary.publicSite?.faq}
        initialProjects={projects}
        brands={brands}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organization).replaceAll("<", "\\u003c"),
        }}
      />
    </>
  );
}
