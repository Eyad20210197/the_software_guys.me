"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Images,
  LoaderCircle,
  Maximize2,
  Pause,
  Play,
  Presentation,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import BrandLogo from "../marketing/BrandLogo.jsx";
import Footer from "../marketing/Footer.jsx";

function resolvePresentationEmbed(rawUrl) {
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();

    // Google Slides -> embed URL
    if (host.includes("docs.google.com") && parsed.pathname.includes("/presentation/d/")) {
      const match = parsed.pathname.match(/\/presentation\/d\/([^/]+)/);
      if (match) {
        return `https://docs.google.com/presentation/d/${match[1]}/embed?start=false&loop=false&delayms=5000`;
      }
    }
    // Canva design -> embed view
    if (host.includes("canva.com") && parsed.pathname.includes("/design/")) {
      const clean = `${parsed.origin}${parsed.pathname.replace(/\/(edit|view).*$/, "/view")}`;
      return `${clean}?embed`;
    }
    // Pitch decks
    if (host.includes("pitch.com")) {
      return rawUrl.replace("/v/", "/embed/");
    }
    // Figma prototypes / decks
    if (host.includes("figma.com")) {
      return `https://www.figma.com/embed?embed_host=softwareguys&url=${encodeURIComponent(rawUrl)}`;
    }
    // Loom walkthrough videos
    if (host.includes("loom.com") && parsed.pathname.includes("/share/")) {
      return rawUrl.replace("/share/", "/embed/");
    }
    // YouTube walkthroughs
    if (host.includes("youtube.com") && parsed.searchParams.get("v")) {
      return `https://www.youtube.com/embed/${parsed.searchParams.get("v")}`;
    }
    if (host === "youtu.be" && parsed.pathname.length > 1) {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }
    // Direct PDF deck
    if (parsed.pathname.toLowerCase().endsWith(".pdf")) {
      return rawUrl;
    }
    return null;
  } catch {
    return null;
  }
}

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
  const [viewMode, setViewMode] = useState(() =>
    initialProject?.heroVideo ? "video" : "screenshots",
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartX = useRef(null);
  const thumbnailsRef = useRef(null);

  const isRtl = locale === "ar";
  const otherLocale = isRtl ? "en" : "ar";

  useEffect(() => {
    if (initialProject) return;
    apiRequest(endpoint)
      .then((data) => {
        setProject(data.project);
        if (data.project?.heroVideo) setViewMode("video");
      })
      .catch((value) => setError(value.message));
  }, [endpoint, initialProject]);

  const mediaList = project?.media || [];
  const activeMedia = mediaList[activeIndex] || mediaList[0];
  const heroVideo = project?.heroVideo || null;
  const embedUrl = resolvePresentationEmbed(project?.presentationUrl);
  const hasPresentationDeck = Boolean(project?.presentationUrl);
  const availableModes = [
    heroVideo ? "video" : null,
    mediaList.length > 0 ? "screenshots" : null,
    hasPresentationDeck ? "presentation" : null,
  ].filter(Boolean);
  const activeMode = availableModes.includes(viewMode)
    ? viewMode
    : availableModes[0] || "screenshots";

  const goNext = useCallback(() => {
    if (!mediaList.length) return;
    setActiveIndex((prev) => (prev + 1) % mediaList.length);
  }, [mediaList.length]);

  const goPrev = useCallback(() => {
    if (!mediaList.length) return;
    setActiveIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  }, [mediaList.length]);

  // Auto-advance slideshow when playing
  useEffect(() => {
    if (!isPlaying || mediaList.length <= 1) return;
    const timer = window.setInterval(goNext, 4500);
    return () => window.clearInterval(timer);
  }, [isPlaying, mediaList.length, goNext]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (isLightboxOpen && event.key === "Escape") {
        setIsLightboxOpen(false);
        return;
      }
      if (activeMode !== "screenshots" && !isLightboxOpen) return;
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
  }, [isLightboxOpen, activeMode, mediaList.length, isRtl, goNext, goPrev]);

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
        if (isRtl) goPrev();
        else goNext();
      } else {
        if (isRtl) goNext();
        else goPrev();
      }
    }
  }

  const destination = backHref || `/${locale}`;
  const destinationLabel = backLabel || messages.backToHome;

  if (error)
    return (
      <main className="tsg-state-page">
        <div className="tsg-state-card">
          <p className="form-error">{error}</p>
          <div className="tsg-state-actions">
            <Link className="tsg-btn tsg-btn-blue" href={destination}>
              {destinationLabel}
            </Link>
          </div>
        </div>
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
    media?.alt ||
    (locale === "ar" ? media?.altAr : media?.altEn) ||
    localized.title;

  const caption = (media) =>
    media?.caption ||
    (locale === "ar" ? media?.captionAr : media?.captionEn) ||
    "";

  const displayTags = project.services?.length
    ? project.services
    : project.technologies || [];

  return (
    <div className="tsg-subpage-wrap">
      <header className="tsg-subpage-header">
        <div className="tsg-shell tsg-subpage-header-inner">
          <Link href={`/${locale}`} aria-label={messages.backToHome}>
            <BrandLogo variant="dark" compact />
          </Link>
          <div className="tsg-subpage-nav">
            <Link className="tsg-subpage-back" href={destination}>
              <ArrowLeft size={16} />
              <span>{destinationLabel}</span>
            </Link>
            {project.slug && (
              <Link
                className="tsg-lang-pill is-light-surface"
                href={`/${otherLocale}/work/${project.slug}`}
              >
                {isRtl ? "EN" : "العربية"}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="tsg-shell tsg-case-body">
        {/* Executive Brief Header */}
        <section className="tsg-case-hero">
          <div className="tsg-case-meta">
            <span className="tsg-project-status">
              {messages.statuses[project.developmentStatus]}
            </span>
            {project.clientName && (
              <span className="tsg-case-meta-pill">
                <strong>{messages.clientLabel || "Client"}:</strong>{" "}
                {project.clientName}
              </span>
            )}
            {project.clientIndustry && (
              <span className="tsg-case-meta-pill">
                <strong>{messages.industryLabel || "Industry"}:</strong>{" "}
                {project.clientIndustry}
              </span>
            )}
          </div>

          <h1>{localized.title}</h1>
          <p className="tsg-case-summary">{localized.summary}</p>

          {!!displayTags.length && (
            <div className="tsg-project-tags">
              {displayTags.map((tag, index) => (
                <span key={`${tag}-${index}`}>{tag}</span>
              ))}
            </div>
          )}

          {/* Live Production Link, Presentation & Inquiry Actions */}
          <div className="tsg-case-action-bar">
            {project.liveUrl && (
              <a
                className="tsg-btn tsg-btn-blue"
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{messages.visitLive || "Visit Live Project"}</span>
                <ArrowUpRight size={17} />
              </a>
            )}
            {hasPresentationDeck && (
              <a
                className="tsg-btn tsg-btn-outline"
                href={project.presentationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Presentation size={17} />
                <span>{messages.openPresentation || "Open Presentation"}</span>
                <ArrowUpRight size={16} />
              </a>
            )}
            {showInquiryCta && (
              <Link
                className={`tsg-btn ${project.liveUrl ? "tsg-btn-outline" : "tsg-btn-blue"}`}
                href={`/${locale}/start-project?project=${encodeURIComponent(project.slug)}`}
              >
                <span>{messages.startProject}</span>
                <ArrowRight size={17} />
              </Link>
            )}
          </div>
        </section>

        {/* Multi-Mode Showcase Stage: Hero Video + Screenshots + Presentation Deck */}
        {availableModes.length > 0 && (
          <section
            className="case-showcase"
            aria-label={messages.screensShowcase || "Showcase"}
          >
            {availableModes.length > 1 && (
              <div className="tsg-showcase-mode-bar" role="tablist">
                {heroVideo && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMode === "video"}
                    className={`tsg-mode-tab ${activeMode === "video" ? "is-active" : ""}`}
                    onClick={() => {
                      setIsPlaying(false);
                      setViewMode("video");
                    }}
                  >
                    <Film size={16} />
                    <span>{messages.videoTab || "Hero Video"}</span>
                  </button>
                )}
                {mediaList.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMode === "screenshots"}
                    className={`tsg-mode-tab ${activeMode === "screenshots" ? "is-active" : ""}`}
                    onClick={() => setViewMode("screenshots")}
                  >
                    <Images size={16} />
                    <span>
                      {messages.screenshotsTab || "Screenshots"} ({mediaList.length})
                    </span>
                  </button>
                )}
                {hasPresentationDeck && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMode === "presentation"}
                    className={`tsg-mode-tab ${activeMode === "presentation" ? "is-active" : ""}`}
                    onClick={() => {
                      setIsPlaying(false);
                      setViewMode("presentation");
                    }}
                  >
                    <Presentation size={16} />
                    <span>{messages.presentationTab || "Presentation"}</span>
                  </button>
                )}
              </div>
            )}

            {/* Cinema Hero Video Panel */}
            {heroVideo && activeMode === "video" && (
              <div className="tsg-hero-video-card">
                <div className="case-stage-topbar">
                  <span className="case-screen-counter">
                    {messages.videoTab || "Hero Video"}
                  </span>
                  {mediaList.length > 0 && (
                    <button
                      type="button"
                      className="case-fullscreen-btn tsg-play-btn"
                      onClick={() => setViewMode("screenshots")}
                    >
                      <Images size={15} />
                      <span>
                        {messages.screenshotsTab || "Screenshots"} ({mediaList.length})
                      </span>
                    </button>
                  )}
                </div>
                <div className="tsg-hero-video-wrap">
                  <video
                    src={heroVideo.url}
                    poster={mediaList[0]?.url || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="tsg-hero-video-el"
                  />
                </div>
              </div>
            )}

            {/* Presentation Deck Panel */}
            {hasPresentationDeck && activeMode === "presentation" && (
                <div className="tsg-presentation-card">
                  <div className="case-stage-topbar">
                    <span className="case-screen-counter">
                      {messages.presentationTab || "Presentation"}
                    </span>
                    <a
                      className="tsg-presentation-ext"
                      href={project.presentationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{messages.openPresentation || "Open Presentation"}</span>
                      <ArrowUpRight size={15} />
                    </a>
                  </div>

                  {embedUrl ? (
                    <div className="tsg-presentation-embed">
                      <iframe
                        src={embedUrl}
                        title={`${localized.title} — ${messages.presentationTab || "Presentation"}`}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="tsg-presentation-fallback">
                      <Presentation size={38} />
                      <h3>{localized.title}</h3>
                      <p>{localized.summary}</p>
                      <a
                        className="tsg-btn tsg-btn-yellow"
                        href={project.presentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>
                          {messages.openPresentation || "Open Presentation"}
                        </span>
                        <ArrowUpRight size={17} />
                      </a>
                    </div>
                  )}
                </div>
              )}

            {/* Screenshots Gallery + Built-In Slideshow Presentation Mode */}
            {mediaList.length > 0 && activeMode === "screenshots" && (
              <>
                <div
                  className="case-stage-card"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  <div className="case-stage-topbar">
                    <span className="case-screen-counter">
                      {activeIndex + 1} {messages.screenOf || "/"}{" "}
                      {mediaList.length}
                    </span>
                    <div className="tsg-stage-tools">
                      {mediaList.length > 1 && (
                        <button
                          type="button"
                          className="case-fullscreen-btn tsg-play-btn"
                          onClick={() => setIsPlaying((prev) => !prev)}
                          title={
                            isPlaying
                              ? messages.pauseSlideshow || "Pause slideshow"
                              : messages.playSlideshow || "Play slideshow"
                          }
                          aria-label={
                            isPlaying
                              ? messages.pauseSlideshow || "Pause slideshow"
                              : messages.playSlideshow || "Play slideshow"
                          }
                        >
                          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                          <span>
                            {isPlaying
                              ? messages.pauseSlideshow || "Pause"
                              : messages.playSlideshow || "Slideshow"}
                          </span>
                        </button>
                      )}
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
                  </div>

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
                    />
                  </div>

                  {mediaList.length > 1 && (
                    <>
                      <button
                        type="button"
                        className={`case-nav-btn case-nav-prev ${isRtl ? "rtl-prev" : ""}`}
                        onClick={() => {
                          setIsPlaying(false);
                          goPrev();
                        }}
                        title={messages.previousScreen || "Previous"}
                        aria-label={messages.previousScreen || "Previous"}
                      >
                        {isRtl ? (
                          <ChevronRight size={22} />
                        ) : (
                          <ChevronLeft size={22} />
                        )}
                      </button>
                      <button
                        type="button"
                        className={`case-nav-btn case-nav-next ${isRtl ? "rtl-next" : ""}`}
                        onClick={() => {
                          setIsPlaying(false);
                          goNext();
                        }}
                        title={messages.nextScreen || "Next"}
                        aria-label={messages.nextScreen || "Next"}
                      >
                        {isRtl ? (
                          <ChevronLeft size={22} />
                        ) : (
                          <ChevronRight size={22} />
                        )}
                      </button>
                    </>
                  )}
                </div>

                {(caption(activeMedia) || activeMedia.attribution) && (
                  <div className="case-stage-caption">
                    {caption(activeMedia) && <span>{caption(activeMedia)}</span>}
                    {caption(activeMedia) && activeMedia.attribution && (
                      <span> — </span>
                    )}
                    {activeMedia.attribution && (
                      <small>{activeMedia.attribution}</small>
                    )}
                  </div>
                )}

                {mediaList.length > 1 && (
                  <div className="case-thumbnails" ref={thumbnailsRef}>
                    {mediaList.map((media, index) => (
                      <button
                        type="button"
                        key={media.id || index}
                        data-thumb-index={index}
                        className={`case-thumb-btn ${index === activeIndex ? "active" : ""}`}
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveIndex(index);
                        }}
                        aria-label={`View photo ${index + 1}`}
                      >
                        <Image
                          src={media.url}
                          alt={alt(media)}
                          width={120}
                          height={75}
                        />
                        <span className="case-thumb-number">{index + 1}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Structured Project Narrative: Challenge -> Solution -> Business Outcome */}
        <section className="tsg-case-narrative">
          {[
            [messages.challenge, localized.challenge],
            [messages.solution, localized.solution],
            [messages.outcome, localized.outcome],
          ].map(([title, value], index) => (
            <article className="tsg-case-story-card" key={title}>
              <span className="tsg-service-num">0{index + 1}</span>
              <h2>{title}</h2>
              <p>{value}</p>
            </article>
          ))}
        </section>

        {showInquiryCta && (
          <section className="tsg-case-cta">
            <div>
              <p className="tsg-eyebrow-yellow">
                {isRtl ? "ابدأ مشروعك" : "START A PROJECT"}
              </p>
              <h2>{messages.startProject}</h2>
            </div>
            <Link
              className="tsg-btn tsg-btn-yellow"
              href={`/${locale}/start-project?project=${encodeURIComponent(project.slug)}`}
            >
              {messages.startProject}
              <ArrowRight size={18} />
            </Link>
          </section>
        )}
      </main>

      <Footer locale={locale} />

      {isLightboxOpen && activeMedia && (
        <div
          className="case-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div
            className="case-lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="case-lightbox-header">
              <span>
                {activeIndex + 1} {messages.screenOf || "/"} {mediaList.length}
                {caption(activeMedia) ? ` · ${caption(activeMedia)}` : ""}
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
                    {isRtl ? (
                      <ChevronRight size={28} />
                    ) : (
                      <ChevronLeft size={28} />
                    )}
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
                    {isRtl ? (
                      <ChevronLeft size={28} />
                    ) : (
                      <ChevronRight size={28} />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
