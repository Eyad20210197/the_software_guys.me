"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Maximize2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

export default function ProjectCaseStudy({
  locale,
  messages,
  endpoint,
  initialProject = null,
  backHref,
  backLabel,
  showInquiryCta = true,
}) {
  const [project, setProject] = useState(initialProject);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartX = useRef(null);
  const thumbnailsRef = useRef(null);

  const isRtl = locale === "ar";

  useEffect(() => {
    if (initialProject) return;
    apiRequest(endpoint)
      .then((data) => setProject(data.project))
      .catch((value) => setError(value.message));
  }, [endpoint, initialProject]);

  const mediaList = project?.media || [];
  const activeMedia = mediaList[activeIndex] || mediaList[0];

  const goNext = useCallback(() => {
    if (!mediaList.length) return;
    setActiveIndex((prev) => (prev + 1) % mediaList.length);
  }, [mediaList.length]);

  const goPrev = useCallback(() => {
    if (!mediaList.length) return;
    setActiveIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  }, [mediaList.length]);

  // Keyboard navigation for arrow keys and escape
  useEffect(() => {
    function handleKeyDown(event) {
      if (isLightboxOpen && event.key === "Escape") {
        setIsLightboxOpen(false);
        return;
      }
      if (!mediaList.length || mediaList.length <= 1) return;

      if (event.key === "ArrowRight") {
        if (isRtl) goPrev();
        else goNext();
      } else if (event.key === "ArrowLeft") {
        if (isRtl) goNext();
        else goPrev();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, mediaList.length, isRtl, goNext, goPrev]);

  // Auto-scroll active thumbnail into view
  useEffect(() => {
    if (!thumbnailsRef.current) return;
    const activeThumb = thumbnailsRef.current.querySelector(
      `[data-thumb-index="${activeIndex}"]`,
    );
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeIndex]);

  // Touch swipe handling
  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null || mediaList.length <= 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    touchStartX.current = null;

    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        // Swiped left
        if (isRtl) goPrev();
        else goNext();
      } else {
        // Swiped right
        if (isRtl) goNext();
        else goPrev();
      }
    }
  }

  const destination = backHref || `/${locale}`;
  const destinationLabel = backLabel || messages.backToHome;

  if (error)
    return (
      <main className="case-state">
        <p className="form-error">{error}</p>
        <Link href={destination}>{destinationLabel}</Link>
      </main>
    );

  if (!project)
    return (
      <main className="case-state">
        <LoaderCircle className="spin" />
      </main>
    );

  const localized = project.translations
    ? project.translations[locale]
    : project;

  const alt = (media) =>
    media?.alt || (locale === "ar" ? media?.altAr : media?.altEn) || localized.title;

  return (
    <main className="case-page">
      <header>
        <Link href={destination}>
          <ArrowLeft size={17} />
          {destinationLabel}
        </Link>
        <span>{messages.statuses[project.developmentStatus]}</span>
      </header>

      <section className="case-hero">
        <p>{project.slug}</p>
        <h1>{localized.title}</h1>
        <div>{localized.summary}</div>
        <div className="case-tags">
          {[...(project.services || []), ...(project.technologies || [])].map(
            (tag, index) => (
              <span key={`${tag}-${index}`}>{tag}</span>
            ),
          )}
        </div>
      </section>

      {/* Big Preview Screen Carousel */}
      {mediaList.length > 0 && (
        <section className="case-showcase" aria-label={messages.screensShowcase || "Showcase"}>
          <div
            className="case-stage-card"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Top Bar with counter & fullscreen */}
            <div className="case-stage-topbar">
              <span className="case-screen-counter">
                {activeIndex + 1} {messages.screenOf || "/"} {mediaList.length}
              </span>
              <button
                type="button"
                className="case-fullscreen-btn"
                onClick={() => setIsLightboxOpen(true)}
                title={messages.openFullscreen || "Fullscreen"}
                aria-label={messages.openFullscreen || "Fullscreen"}
              >
                <Maximize2 size={16} />
              </button>
            </div>

            {/* Big Preview Display */}
            <div
              className="case-stage-screen"
              onClick={() => setIsLightboxOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setIsLightboxOpen(true)}
              title={messages.openFullscreen || "Click to enlarge"}
            >
              <Image
                src={activeMedia.url}
                alt={alt(activeMedia)}
                fill
                priority
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="case-stage-image"
                unoptimized
              />
            </div>

            {/* Carousel Navigation Buttons */}
            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  className={`case-nav-btn case-nav-prev ${isRtl ? "rtl-prev" : ""}`}
                  onClick={goPrev}
                  title={messages.previousScreen || "Previous"}
                  aria-label={messages.previousScreen || "Previous"}
                >
                  {isRtl ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
                </button>
                <button
                  type="button"
                  className={`case-nav-btn case-nav-next ${isRtl ? "rtl-next" : ""}`}
                  onClick={goNext}
                  title={messages.nextScreen || "Next"}
                  aria-label={messages.nextScreen || "Next"}
                >
                  {isRtl ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
                </button>
              </>
            )}
          </div>

          {/* Caption & Attribution */}
          {(activeMedia.caption || activeMedia.attribution) && (
            <div className="case-stage-caption">
              {activeMedia.caption && <span>{activeMedia.caption}</span>}
              {activeMedia.caption && activeMedia.attribution && <span> — </span>}
              {activeMedia.attribution && <small>{activeMedia.attribution}</small>}
            </div>
          )}

          {/* Thumbnails Filmstrip */}
          {mediaList.length > 1 && (
            <div className="case-thumbnails" ref={thumbnailsRef}>
              {mediaList.map((media, index) => (
                <button
                  type="button"
                  key={media.id || index}
                  data-thumb-index={index}
                  className={`case-thumb-btn ${index === activeIndex ? "active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`View photo ${index + 1}`}
                >
                  <Image
                    src={media.url}
                    alt={alt(media)}
                    width={120}
                    height={75}
                    unoptimized
                  />
                  <span className="case-thumb-number">{index + 1}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Case Study Written Narrative */}
      <section className="case-sections">
        {[
          [messages.challenge, localized.challenge],
          [messages.solution, localized.solution],
          [messages.outcome, localized.outcome],
        ].map(([title, value], index) => (
          <article key={title}>
            <span>0{index + 1}</span>
            <h2>{title}</h2>
            <p>{value}</p>
          </article>
        ))}
      </section>

      {showInquiryCta && (
        <section className="case-cta">
          <h2>{messages.startProject}</h2>
          <Link
            className="button primary"
            href={`/${locale}/start-project?project=${encodeURIComponent(project.slug)}`}
          >
            {messages.startProject}
          </Link>
        </section>
      )}

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && activeMedia && (
        <div
          className="case-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div className="case-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="case-lightbox-header">
              <span>
                {activeIndex + 1} {messages.screenOf || "/"} {mediaList.length}
                {activeMedia.caption ? ` · ${activeMedia.caption}` : ""}
              </span>
              <button
                type="button"
                className="case-lightbox-close"
                onClick={() => setIsLightboxOpen(false)}
                aria-label={messages.closeFullscreen || "Close"}
              >
                <X size={20} />
              </button>
            </div>

            <div className="case-lightbox-viewer">
              <Image
                src={activeMedia.url}
                alt={alt(activeMedia)}
                fill
                sizes="100vw"
                className="case-lightbox-image"
                unoptimized
              />

              {mediaList.length > 1 && (
                <>
                  <button
                    type="button"
                    className="case-lightbox-nav prev"
                    onClick={(e) => {
                      e.stopPropagation();
                      goPrev();
                    }}
                    aria-label={messages.previousScreen || "Previous"}
                  >
                    {isRtl ? <ChevronRight size={28} /> : <ChevronLeft size={28} />}
                  </button>
                  <button
                    type="button"
                    className="case-lightbox-nav next"
                    onClick={(e) => {
                      e.stopPropagation();
                      goNext();
                    }}
                    aria-label={messages.nextScreen || "Next"}
                  >
                    {isRtl ? <ChevronLeft size={28} /> : <ChevronRight size={28} />}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
