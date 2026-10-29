const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/ar/staff/", "/en/staff/"] }, sitemap: `${baseUrl}/sitemap.xml`, host: baseUrl };
}

