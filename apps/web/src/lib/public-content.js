const INTERNAL_API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function publicRequest(path) {
  const response = await fetch(`${INTERNAL_API_URL}/api/v1${path}`, { next: { revalidate: 60 } });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error?.message || "Public content could not be loaded.");
    error.status = response.status;
    throw error;
  }
  return body.data;
}

export async function getHomeContent(locale) {
  return (await publicRequest(`/content/home?locale=${locale}`)).content;
}
export async function getPublicContentPage(key, locale) {
  return (await publicRequest(`/content/pages/${encodeURIComponent(key)}?locale=${locale}`)).page;
}
export async function getPublicContentIndex(locale) {
  return (await publicRequest(`/content/index?locale=${locale}`)).pages;
}

