"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

export default function PublicProjects({ locale, messages, initialProjects = [] }) {
  const [projects, setProjects] = useState(initialProjects);
  useEffect(() => {
    if (initialProjects.length > 0) return;
    apiRequest(`/projects?locale=${locale}`)
      .then((data) => setProjects(data.projects || []))
      .catch(() => {});
  }, [initialProjects, locale]);
  if (!projects.length) return null;

  return (
    <section className="public-work" id="work">
      <div className="section-inner">
        <div className="section-head">
          <div>
            <p className="mini">{messages.publicLabel}</p>
            <h2>
              {messages.publicTitle}
              <br />
              <span>{messages.publicAccent}</span>
            </h2>
          </div>
          <p>{messages.publicIntro}</p>
        </div>
        <div className="public-project-grid">
          {projects.map((project) => (
            <article key={project.id}>
              <div className="project-cover">
                {project.media[0] && (
                  <Image
                    src={project.media[0].url}
                    alt={project.media[0].alt}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                )}
              </div>
              <span>{messages.statuses[project.developmentStatus]}</span>
              <h3>{project.title}</h3>
              <p>{project.summary}</p>
              <div className="project-tags">
                {(project.technologies || []).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <Link href={`/${locale}/work/${project.slug}`}>
                {messages.viewCaseStudy}
                <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
