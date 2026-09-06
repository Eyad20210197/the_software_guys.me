"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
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

  useEffect(() => {
    if (initialProject) return;
    apiRequest(endpoint)
      .then((data) => setProject(data.project))
      .catch((value) => setError(value.message));
  }, [endpoint, initialProject]);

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
    media.alt || (locale === "ar" ? media.altAr : media.altEn);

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
      {project.media?.[0] && (
        <div className="case-cover">
          <Image
            src={project.media[0].url}
            alt={alt(project.media[0])}
            fill
            unoptimized
          />
        </div>
      )}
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
      <section className="case-gallery">
        {project.media?.slice(1).map((media) => (
          <figure key={media.id}>
            <Image
              src={media.url}
              alt={alt(media)}
              width={900}
              height={600}
              unoptimized
            />
            {(media.caption || media.attribution) && (
              <figcaption>
                {media.caption}
                {media.caption && media.attribution ? " — " : ""}
                {media.attribution}
              </figcaption>
            )}
          </figure>
        ))}
      </section>
    </main>
  );
}
