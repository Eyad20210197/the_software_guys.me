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
  return {
    title: project.seoTitle || project.title,
    description: project.seoDescription || project.summary,
    alternates: {
      canonical: `/${locale}/work/${project.slug}`,
      languages: { ar: `/ar/work/${project.slug}`, en: `/en/work/${project.slug}` },
    },
  };
}

export default async function CaseStudyPage({ params }) {
  const { locale, slug } = await params;
  const project = await getProject(locale, slug);
  if (!project) notFound();
  return <ProjectCaseStudy locale={locale} messages={getDictionary(locale).projects} endpoint="" initialProject={project} />;
}
