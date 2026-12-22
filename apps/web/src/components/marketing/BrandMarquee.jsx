"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

function normalizeBrand(item) {
  const href = item.href || "";
  return {
    id: item.id || item.name,
    name: item.name,
    logo: item.logo || "",
    industry: item.industry || "",
    href: href || null,
    external: Boolean(href && /^https?:\/\//i.test(href)),
  };
}

function BrandCard({ item, dir }) {
  const initials = item.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");

  const inner = (
    <>
      {item.logo ? (
        <span className="tsg-marquee-logo-box">
          <img
            src={item.logo}
            alt={item.name}
            className="tsg-marquee-logo-img"
            loading="lazy"
          />
        </span>
      ) : (
        <span className="tsg-marquee-monogram" aria-hidden="true">
          {initials}
        </span>
      )}
      <span className="tsg-marquee-copy">
        <strong>{item.name}</strong>
        {item.industry && <small>{item.industry}</small>}
      </span>
      {item.href && (
        <ArrowUpRight
          className="tsg-marquee-link-icon"
          size={16}
          aria-hidden="true"
        />
      )}
    </>
  );

  if (item.href && item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        dir={dir}
        className="tsg-marquee-pill is-brand is-clickable"
      >
        {inner}
      </a>
    );
  }
  if (item.href) {
    return (
      <Link
        href={item.href}
        dir={dir}
        className="tsg-marquee-pill is-brand is-clickable"
      >
        {inner}
      </Link>
    );
  }
  return (
    <div dir={dir} className="tsg-marquee-pill is-brand">
      {inner}
    </div>
  );
}

export default function BrandMarquee({
  locale = "en",
  brands: initialBrands = [],
  labels = {},
  inquiryHref = "/en/start-project",
}) {
  const [brands, setBrands] = useState(() =>
    (initialBrands || []).map(normalizeBrand),
  );

  useEffect(() => {
    apiRequest("/brands")
      .then((data) => {
        const live = (data?.brands || []).map(normalizeBrand);
        if (live.length > 0 || initialBrands.length === 0) {
          setBrands(live);
        }
      })
      .catch(() => {});
  }, [initialBrands.length]);

  if (!brands.length) return null;

  const isAr = locale === "ar";
  const cardDir = isAr ? "rtl" : "ltr";
  const eyebrow =
    labels.brandsEyebrow ||
    (isAr ? "علامات وشركات اشتغلنا معاها" : "Brands we've worked with");
  const nextCta = labels.nextCta || (isAr ? "ابدأ مشروعك" : "Start a Project");

  // Repeat short lists so the infinite marquee stays smooth and gap-free on wide screens
  const repeatCount = Math.max(2, Math.ceil(10 / brands.length));
  const trackItems = Array.from({ length: repeatCount }, (_, rep) =>
    brands.map((item, idx) => ({
      ...item,
      _trackKey: `${item.id || idx}-${rep}`,
    })),
  ).flat();

  return (
    <section className="tsg-brands-band" aria-label={eyebrow} data-depth-3d>
      <div className="tsg-shell tsg-brands-head">
        <div className="tsg-brands-label">
          <span className="tsg-pulse-dot" aria-hidden="true" />
          <p>{eyebrow}</p>
        </div>
        <Link className="tsg-brands-next" href={inquiryHref}>
          <span>{nextCta}</span>
          <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="tsg-marquee-viewport" dir="ltr">
        <div className="tsg-marquee-track">
          <div className="tsg-marquee-group">
            {trackItems.map((item) => (
              <BrandCard key={item._trackKey} item={item} dir={cardDir} />
            ))}
          </div>
          <div className="tsg-marquee-group" aria-hidden="true">
            {trackItems.map((item) => (
              <BrandCard
                key={`dup-${item._trackKey}`}
                item={item}
                dir={cardDir}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
