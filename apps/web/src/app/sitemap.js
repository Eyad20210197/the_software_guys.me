import { getPublicContentIndex } from "../lib/public-content.js";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const apiUrl = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default async function sitemap() {
  const entries = [];
  for (const locale of ["en", "ar"]) {
    entries.push({ url: `${baseUrl}/${locale}`, changeFrequency: "weekly", priority: 1, alternates: { languages: { en: `${baseUrl}/en`, ar: `${baseUrl}/ar` } } });
    entries.push({
      url: `${baseUrl}/${locale}/start-project`,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: { en: `${baseUrl}/en/start-project`, ar: `${baseUrl}/ar/start-project` } },
    });
    try {
      const [pages, projectResponse] = await Promise.all([
        getPublicContentIndex(locale),
        fetch(`${apiUrl}/api/v1/projects?locale=${locale}`, { next: { revalidate: 300 } }).then((response) => response.json()),
      ]);
      for (const page of pages) entries.push({ url: `${baseUrl}/${locale}/${page.key}`, lastModified: page.updatedAt || page.publishedAt, changeFrequency: "monthly", priority: 0.7, alternates: { languages: { en: `${baseUrl}/en/${page.key}`, ar: `${baseUrl}/ar/${page.key}` } } });
      for (const project of projectResponse.data?.projects || []) entries.push({ url: `${baseUrl}/${locale}/work/${project.slug}`, lastModified: project.publishedAt, changeFrequency: "monthly", priority: 0.8, alternates: { languages: { en: `${baseUrl}/en/work/${project.slug}`, ar: `${baseUrl}/ar/work/${project.slug}` } } });
    } catch {
      // Core routes remain discoverable during a temporary API outage.
    }
  }
  return entries;
}

