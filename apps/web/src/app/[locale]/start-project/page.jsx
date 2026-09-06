import InquiryWizard from "../../../components/inquiries/InquiryWizard.jsx";
import { getDictionary } from "../../i18n.js";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const text = getDictionary(locale).inquiry;
  return {
    title: text.metaTitle,
    description: text.metaDescription,
    alternates: {
      canonical: `/${locale}/start-project`,
      languages: { ar: "/ar/start-project", en: "/en/start-project" },
    },
  };
}

export default async function StartProjectPage({ params, searchParams }) {
  const { locale } = await params;
  const query = await searchParams;
  const source = {
    sourcePath: `/${locale}/start-project`,
    utmSource: query.utm_source || "",
    utmMedium: query.utm_medium || "",
    utmCampaign: query.utm_campaign || "",
    utmContent: query.utm_content || "",
    utmTerm: query.utm_term || "",
  };
  return (
    <InquiryWizard
      locale={locale}
      projectSlug={query.project || ""}
      source={source}
      text={getDictionary(locale).inquiry}
    />
  );
}
