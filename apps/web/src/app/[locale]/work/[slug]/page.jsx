import { notFound } from "next/navigation";
import ProjectCaseStudy from "../../../../components/projects/ProjectCaseStudy.jsx";
import { getDictionary } from "../../../i18n.js";

const publicApiUrl = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function getProject(locale, slug) {
  const response = await fetch(`${publicApiUrl}/api/v1/projects/${encodeURIComponent(slug)}?locale=${locale}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Project service is unavailable.");
  return (await response.json()).data.project;
}

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const project = await getProject(locale, slug);
  if (!project) return {};
  const title = project.seoTitle || project.title;
  const description = project.seoDescription || project.summary;
  const imageUrl = project.media?.[0]?.url;
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}/work/${project.slug}`,
      languages: { ar: `/ar/work/${project.slug}`, en: `/en/work/${project.slug}` },
    },
    openGraph: {
      title,
      description,
      type: "article",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      ...(imageUrl ? { images: [{ url: imageUrl, alt: project.media?.[0]?.alt || title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default async function CaseStudyPage({ params }) {
  const { locale, slug } = await params;
  const project = await getProject(locale, slug);
  if (!project) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/${locale}/work/${project.slug}`,
    ...(project.media?.[0]?.url ? { image: project.media[0].url } : {}),
  };
  return (
    <>
      <ProjectCaseStudy locale={locale} messages={getDictionary(locale).projects} endpoint="" initialProject={project} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />
    </>
  );
}
