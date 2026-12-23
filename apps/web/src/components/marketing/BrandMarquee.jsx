"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

function BrandCard({ item, dir, onImageReady }) {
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
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={onImageReady}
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
        draggable={false}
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
        draggable={false}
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
  const [repeatCount, setRepeatCount] = useState(() =>
    initialBrands?.length ? Math.max(2, Math.ceil(6 / initialBrands.length)) : 2,
  );

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const groupRef = useRef(null);
  const offsetRef = useRef(0);
  const groupWidthRef = useRef(0);
  const mousePausedRef = useRef(false);
  const touchStateRef = useRef({
    active: false,
    dragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
  });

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

  useEffect(() => {
    if (!brands.length) return undefined;

    const measure = () => {
      const viewport = viewportRef.current;
      const group = groupRef.current;
      if (!viewport || !group) return;
      const measuredGroupWidth = group.getBoundingClientRect().width;
      const viewportWidth = viewport.getBoundingClientRect().width;
      if (measuredGroupWidth > 0) {
        groupWidthRef.current = measuredGroupWidth;
        if (offsetRef.current >= measuredGroupWidth) {
          offsetRef.current %= measuredGroupWidth;
        }
        if (viewportWidth > 0) {
          const singleSetWidth = measuredGroupWidth / repeatCount;
          if (singleSetWidth > 20) {
            const needed = Math.max(
              1,
              Math.min(10, Math.ceil((viewportWidth + 160) / singleSetWidth)),
            );
            if (needed !== repeatCount) {
              setRepeatCount(needed);
            }
          }
        }
      }
    };

    measure();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      if (viewportRef.current) observer.observe(viewportRef.current);
      if (groupRef.current) observer.observe(groupRef.current);
    }
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [brands, repeatCount]);

  useEffect(() => {
    if (!brands.length) return undefined;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speedPxPerSec = reducedMotion ? 20 : 54;

    let rafId = 0;
    let lastTime = 0;

    const applyTransform = () => {
      const track = trackRef.current;
      if (!track) return;
      const x = -offsetRef.current;
      const value = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      track.style.webkitTransform = value;
      track.style.transform = value;
    };

    const tick = (now) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const width =
        groupWidthRef.current ||
        groupRef.current?.getBoundingClientRect().width ||
        0;
      if (width > 0) {
        groupWidthRef.current = width;
        if (
          document.visibilityState === "visible" &&
          !mousePausedRef.current &&
          !touchStateRef.current.active
        ) {
          offsetRef.current = (offsetRef.current + speedPxPerSec * dt) % width;
          applyTransform();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [brands]);

  if (!brands.length) return null;

  const isAr = locale === "ar";
  const cardDir = isAr ? "rtl" : "ltr";
  const eyebrow =
    labels.brandsEyebrow ||
    (isAr ? "علامات وشركات اشتغلنا معاها" : "Brands we've worked with");
  const nextCta = labels.nextCta || (isAr ? "ابدأ مشروعك" : "Start a Project");

  const trackItems = Array.from({ length: repeatCount }, (_, rep) =>
    brands.map((item, idx) => ({
      ...item,
      _trackKey: `${item.id || idx}-${rep}`,
    })),
  ).flat();

  function refreshGroupWidth() {
    const width = groupRef.current?.getBoundingClientRect().width || 0;
    if (width > 0) groupWidthRef.current = width;
  }

  function handlePointerEnter(event) {
    if (event.pointerType === "mouse") {
      mousePausedRef.current = true;
    }
  }

  function handlePointerLeave(event) {
    if (event.pointerType === "mouse") {
      mousePausedRef.current = false;
    }
  }

  function handleTouchStart(event) {
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStateRef.current = {
      active: true,
      dragging: false,
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
    };
  }

  function handleTouchMove(event) {
    const touch = event.touches?.[0];
    const state = touchStateRef.current;
    if (!touch || !state.active) return;

    const totalDx = Math.abs(touch.clientX - state.startX);
    const totalDy = Math.abs(touch.clientY - state.startY);
    if (!state.dragging) {
      if (totalDx > 6 && totalDx > totalDy) {
        state.dragging = true;
      } else if (totalDy > 6) {
        // User is vertically scrolling the page — release marquee immediately
        state.active = false;
        return;
      } else {
        return;
      }
    }

    const deltaX = state.lastX - touch.clientX;
    state.lastX = touch.clientX;
    const width = groupWidthRef.current;
    if (width > 0 && trackRef.current) {
      let next = (offsetRef.current + deltaX) % width;
      if (next < 0) next += width;
      offsetRef.current = next;
      const value = `translate3d(${(-next).toFixed(2)}px, 0, 0)`;
      trackRef.current.style.webkitTransform = value;
      trackRef.current.style.transform = value;
    }
  }

  function handleTouchEnd() {
    touchStateRef.current.active = false;
    touchStateRef.current.dragging = false;
  }

  return (
    <section className="tsg-brands-band" aria-label={eyebrow}>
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

      <div
        ref={viewportRef}
        className="tsg-marquee-viewport"
        dir="ltr"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div ref={trackRef} className="tsg-marquee-track">
          <div ref={groupRef} className="tsg-marquee-group">
            {trackItems.map((item) => (
              <BrandCard
                key={item._trackKey}
                item={item}
                dir={cardDir}
                onImageReady={refreshGroupWidth}
              />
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
