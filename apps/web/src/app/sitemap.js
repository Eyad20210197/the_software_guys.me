import { getPublicContentIndex } from "../lib/public-content.js";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const apiUrl = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default async function sitemap() {
  const entries = [];
  for (const locale of ["ar", "en"]) {
    entries.push({ url: `${baseUrl}/${locale}`, changeFrequency: "weekly", priority: 1, alternates: { languages: { ar: `${baseUrl}/ar`, en: `${baseUrl}/en` } } });
    entries.push({
      url: `${baseUrl}/${locale}/start-project`,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: { ar: `${baseUrl}/ar/start-project`, en: `${baseUrl}/en/start-project` } },
    });
    try {
      const [pages, projectResponse] = await Promise.all([
        getPublicContentIndex(locale),
        fetch(`${apiUrl}/api/v1/projects?locale=${locale}`, { next: { revalidate: 300 } }).then((response) => response.json()),
      ]);
      for (const page of pages) entries.push({ url: `${baseUrl}/${locale}/${page.key}`, lastModified: page.updatedAt || page.publishedAt, changeFrequency: "monthly", priority: 0.7, alternates: { languages: { ar: `${baseUrl}/ar/${page.key}`, en: `${baseUrl}/en/${page.key}` } } });
      for (const project of projectResponse.data?.projects || []) entries.push({ url: `${baseUrl}/${locale}/work/${project.slug}`, lastModified: project.publishedAt, changeFrequency: "monthly", priority: 0.8, alternates: { languages: { ar: `${baseUrl}/ar/work/${project.slug}`, en: `${baseUrl}/en/work/${project.slug}` } } });
    } catch {
      // Core routes remain discoverable during a temporary API outage.
    }
  }
  return entries;
}

