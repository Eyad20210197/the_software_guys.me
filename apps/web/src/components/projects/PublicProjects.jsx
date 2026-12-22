"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Film } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import TiltCard3D from "../marketing/TiltCard3D.jsx";

export default function PublicProjects({
  locale,
  messages,
  initialProjects = [],
}) {
  const [projects, setProjects] = useState(initialProjects);
  useEffect(() => {
    if (initialProjects.length > 0) return;
    apiRequest(`/projects?locale=${locale}`)
      .then((data) => setProjects(data.projects || []))
      .catch(() => {});
  }, [initialProjects, locale]);

  if (!projects.length) return null;

  return (
    <section className="tsg-section tsg-public-work" id="work" data-reveal>
      <div className="tsg-shell">
        <div className="tsg-section-head">
          <div>
            <p className="tsg-eyebrow-blue">{messages.publicLabel}</p>
            <h2>
              {messages.publicTitle}
              <br />
              <span>{messages.publicAccent}</span>
            </h2>
          </div>
          <p className="tsg-section-intro">{messages.publicIntro}</p>
        </div>

        <div className="tsg-project-grid" data-depth-3d>
          {projects.map((project, index) => {
            const tags = project.services?.length
              ? project.services
              : project.technologies || [];

            return (
              <TiltCard3D
                as="article"
                className="tsg-project-card"
                maxTilt={6}
                key={project.id}
                style={{ "--stagger": `${index * 70}ms` }}
              >
                <div className="tsg-card-sheen" aria-hidden="true" />
                <Link
                  href={`/${locale}/work/${project.slug}`}
                  className="tsg-project-cover"
                  aria-label={project.title}
                >
                  {project.media[0] && (
                    <Image
                      src={project.media[0].url}
                      alt={project.media[0].alt}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  )}
                  <div className="tsg-cover-badges">
                    {project.heroVideo && (
                      <span className="tsg-video-pill">
                        <Film size={12} aria-hidden="true" />
                        {messages.videoBadge || "Video"}
                      </span>
                    )}
                    {project.liveUrl && (
                      <span className="tsg-live-pill">
                        <span className="tsg-live-dot" aria-hidden="true" />
                        {messages.liveBadge || "Live"}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="tsg-project-meta-row">
                  <span className="tsg-project-status">
                    {project.clientIndustry ||
                      messages.statuses[project.developmentStatus]}
                  </span>
                  {project.clientName && (
                    <span className="tsg-project-client">
                      {project.clientName}
                    </span>
                  )}
                </div>

                <h3>{project.title}</h3>
                <p>{project.summary}</p>
                {!!tags.length && (
                  <div className="tsg-project-tags">
                    {tags.slice(0, 4).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                )}

                <div className="tsg-project-card-footer">
                  <Link
                    className="tsg-card-link"
                    href={`/${locale}/work/${project.slug}`}
                  >
                    {messages.viewCaseStudy}
                    <ArrowRight size={16} />
                  </Link>
                  {project.liveUrl && (
                    <a
                      className="tsg-project-live-link"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${messages.visitLive || "Visit Live Project"}: ${project.title}`}
                    >
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                </div>
              </TiltCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );
}
