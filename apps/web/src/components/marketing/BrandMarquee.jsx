"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  GraduationCap,
  HeartPulse,
  Package,
  ShoppingBag,
  Sparkles,
  Truck,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { INDUSTRY_SHOWCASE } from "../../config/brands.js";

const industryIcons = {
  retail: ShoppingBag,
  clinics: HeartPulse,
  restaurants: UtensilsCrossed,
  education: GraduationCap,
  "real-estate": Building2,
  logistics: Truck,
  services: Wrench,
  b2b: Package,
};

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
          <Image
            src={item.logo}
            alt={item.name}
            width={120}
            height={44}
            className="tsg-marquee-logo-img"
            unoptimized={item.logo.endsWith(".svg")}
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
      {item.href && <ArrowUpRight className="tsg-marquee-link-icon" size={16} aria-hidden="true" />}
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
      <Link href={item.href} dir={dir} className="tsg-marquee-pill is-brand is-clickable">
        {inner}
      </Link>
    );
  }
  return <div dir={dir} className="tsg-marquee-pill is-brand">{inner}</div>;
}

function IndustryCard({ item, dir }) {
  const Icon = industryIcons[item.id] || Sparkles;
  return (
    <div dir={dir} className="tsg-marquee-pill is-industry">
      <span className="tsg-marquee-icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className="tsg-marquee-copy">
        <strong>{item.name}</strong>
        <small>{item.tag}</small>
      </span>
    </div>
  );
}

export default function BrandMarquee({
  locale = "en",
  brands = [],
  labels = {},
  inquiryHref = "/en/start-project",
}) {
  const isAr = locale === "ar";
  const hasRealBrands = brands.length > 0;
  const cardDir = isAr ? "rtl" : "ltr";
  const eyebrow = hasRealBrands
    ? labels.brandsEyebrow ||
      (isAr ? "علامات وشركات اشتغلنا معاها" : "Brands we've worked with")
    : labels.industriesEyebrow ||
      (isAr ? "حلول عملية لقطاعات الأعمال في مصر والمنطقة" : "Built for businesses across Egypt & MENA");
  const nextCta = labels.nextCta || (isAr ? "ابدأ مشروعك" : "Start a Project");

  // Repeat short lists so the infinite strip always fills ultra-wide screens smoothly
  const baseList = hasRealBrands
    ? brands
    : INDUSTRY_SHOWCASE[locale] || INDUSTRY_SHOWCASE.en;
  const repeatCount = baseList.length < 4 ? 3 : baseList.length < 7 ? 2 : 1;
  const trackItems = Array.from({ length: repeatCount }, (_, rep) =>
    baseList.map((item, idx) => ({ ...item, _trackKey: `${item.id || idx}-${rep}` })),
  ).flat();

  return (
    <section
      className="tsg-brands-band"
      aria-label={eyebrow}
      data-depth-3d
    >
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

      {/* Infinite seamless marquee — LTR track ensures predictable smooth scroll in both EN and AR */}
      <div className="tsg-marquee-viewport" dir="ltr">
        <div className="tsg-marquee-track">
          <div className="tsg-marquee-group">
            {trackItems.map((item) =>
              hasRealBrands ? (
                <BrandCard key={item._trackKey} item={item} dir={cardDir} />
              ) : (
                <IndustryCard key={item._trackKey} item={item} dir={cardDir} />
              ),
            )}
          </div>
          <div className="tsg-marquee-group" aria-hidden="true">
            {trackItems.map((item) =>
              hasRealBrands ? (
                <BrandCard key={`dup-${item._trackKey}`} item={item} dir={cardDir} />
              ) : (
                <IndustryCard key={`dup-${item._trackKey}`} item={item} dir={cardDir} />
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
