import fs from "node:fs";
import path from "node:path";
import { CLIENT_BRANDS } from "../config/brands.js";

const IMAGE_EXTENSIONS = new Set([".png", ".svg", ".webp", ".jpg", ".jpeg"]);

function humanizeFilename(filename) {
  const base = filename.replace(/\.[^.]+$/, "");
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function discoverBrandLogos() {
  const candidates = [
    path.join(process.cwd(), "public", "assets", "brands"),
    path.join(process.cwd(), "apps", "web", "public", "assets", "brands"),
  ];
  const directory = candidates.find((dir) => fs.existsSync(dir));
  if (!directory) return [];

  try {
    return fs
      .readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({
        name: humanizeFilename(entry.name),
        logo: `/assets/brands/${entry.name}`,
      }));
  } catch {
    return [];
  }
}

export function resolveBrandMarqueeItems({ locale = "en", projects = [] } = {}) {
  const items = [];
  const seenNames = new Set();
  const seenLogos = new Set();

  // 1. Explicit brands from apps/web/src/config/brands.js
  for (const brand of CLIENT_BRANDS) {
    if (!brand?.name) continue;
    const key = brand.name.trim().toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    if (brand.logo) seenLogos.add(brand.logo.toLowerCase());
    items.push({
      id: `brand-${key}`,
      name: brand.name.trim(),
      logo: brand.logo || null,
      industry: brand.industry || "",
      href: brand.href || null,
      external: Boolean(brand.href && /^https?:\/\//i.test(brand.href)),
    });
  }

  // 2. Auto-discovered logo images dropped into public/assets/brands/
  for (const discovered of discoverBrandLogos()) {
    const logoKey = discovered.logo.toLowerCase();
    const nameKey = discovered.name.toLowerCase();
    if (seenLogos.has(logoKey) || seenNames.has(nameKey)) continue;
    seenLogos.add(logoKey);
    seenNames.add(nameKey);
    items.push({
      id: `logo-${nameKey}`,
      name: discovered.name,
      logo: discovered.logo,
      industry: "",
      href: null,
      external: false,
    });
  }

  // 3. Published projects returned from the API (prefers explicit clientName when provided)
  for (const project of projects || []) {
    const displayName = (project?.clientName || project?.title || "").trim();
    if (!displayName) continue;
    const key = displayName.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    items.push({
      id: `project-${project.id || project.slug}`,
      name: displayName,
      logo: null,
      industry: project.clientIndustry || project.services?.[0] || "",
      href: project.slug ? `/${locale}/work/${project.slug}` : null,
      external: false,
    });
  }

  return items;
}
