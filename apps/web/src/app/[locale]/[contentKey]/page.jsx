import { notFound, permanentRedirect } from "next/navigation";
import MarketingPage from "../../../components/marketing/MarketingPage.jsx";
import { getHomeContent, getPublicContentPage } from "../../../lib/public-content.js";

export const revalidate = 300;

async function loadPage(contentKey, locale) {
  try {
    return await getPublicContentPage(contentKey, locale);
  } catch (error) {
    if (error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }) {
  const { locale, contentKey } = await params;
  if (contentKey === "services" || contentKey === "products") {
    return {
      alternates: {
        canonical: `/${locale}#${contentKey}`,
      },
    };
  }
  const page = await loadPage(contentKey, locale);
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.summary,
    alternates: {
      canonical: `/${locale}/${contentKey}`,
      languages: { ar: `/ar/${contentKey}`, en: `/en/${contentKey}` },
    },
    openGraph: { title: page.seoTitle || page.title, description: page.seoDescription || page.summary, type: "website", locale: locale === "ar" ? "ar_EG" : "en_US" },
  };
}

export default async function ContentPage({ params }) {
  const { locale, contentKey } = await params;
  if (contentKey === "services") permanentRedirect(`/${locale}#services`);
  if (contentKey === "products") permanentRedirect(`/${locale}#products`);
  const [page, home] = await Promise.all([loadPage(contentKey, locale), getHomeContent(locale)]);
  const related = contentKey === "services" ? home.services : contentKey === "products" ? home.products : [];
  return <MarketingPage locale={locale} page={page} related={related} />;
}

