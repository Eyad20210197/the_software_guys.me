"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Film,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const blankTranslation = {
  title: "",
  summary: "",
  challenge: "",
  solution: "",
  outcome: "",
  seoTitle: "",
  seoDescription: "",
};
const fields = [
  "title",
  "summary",
  "challenge",
  "solution",
  "outcome",
  "seoTitle",
  "seoDescription",
];
const fieldLimits = {
  title: 160,
  summary: 3000,
  challenge: 10000,
  solution: 10000,
  outcome: 10000,
  seoTitle: 70,
  seoDescription: 170,
};
const maxMediaBytes = 3 * 1024 * 1024;
const maxVideoBytes = 25 * 1024 * 1024;

function LimitedField({
  as = "input",
  defaultValue = "",
  maxLength,
  rows,
  ...props
}) {
  const [length, setLength] = useState(String(defaultValue).length);
  const Field = as;
  return (
    <>
      <Field
        {...props}
        {...(as === "textarea" ? { rows } : {})}
        defaultValue={defaultValue}
        maxLength={maxLength}
        onInput={(event) => setLength(event.currentTarget.value.length)}
      />
      <small
        className={`limit-counter${length >= maxLength * 0.9 ? " near-limit" : ""}`}
      >
        {length} / {maxLength}
      </small>
    </>
  );
}

function TagField({
  defaultValue = "",
  maxItems,
  name,
  placeholder,
  messages,
}) {
  function measure(value) {
    const items = value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    return {
      count: items.length,
      longest: Math.max(0, ...items.map((item) => item.length)),
    };
  }
  const [measurement, setMeasurement] = useState(measure(defaultValue));
  const invalid = measurement.count > maxItems || measurement.longest > 80;
  function update(event) {
    const next = measure(event.currentTarget.value);
    setMeasurement(next);
    event.currentTarget.setCustomValidity(
      next.count > maxItems || next.longest > 80 ? messages.tagLimit : "",
    );
  }
  return (
    <>
      <input
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        onInput={update}
      />
      <small className={`limit-counter${invalid ? " over-limit" : ""}`}>
        {measurement.count} / {maxItems} {messages.items} ·{" "}
        {measurement.longest} / 80 {messages.characters}
      </small>
    </>
  );
}

function projectPayload(form) {
  return {
    slug: form.get("slug"),
    developmentStatus: form.get("developmentStatus"),
    isFeatured: form.get("isFeatured") === "on",
    clientName: form.get("clientName") || "",
    clientIndustry: form.get("clientIndustry") || "",
    liveUrl: form.get("liveUrl") || "",
    presentationUrl: form.get("presentationUrl") || "",
    services: form
      .get("services")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    technologies: form
      .get("technologies")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    translations: Object.fromEntries(
      ["ar", "en"].map((locale) => [
        locale,
        Object.fromEntries(
          fields.map((field) => [field, form.get(`${locale}.${field}`) || ""]),
        ),
      ]),
    ),
  };
}

export default function ProjectsManagement({ locale, dictionary }) {
  const t = dictionary.projects;
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [videoMessage, setVideoMessage] = useState("");
  const [mediaMessage, setMediaMessage] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState([]);

  async function load(selectId) {
    try {
      setIssues([]);
      const data = await apiRequest("/staff/projects");
      setProjects(data.projects);
      if (selectId)
        setSelected(
          data.projects.find((project) => project.id === selectId) || null,
        );
    } catch {
      setError(t.loadError);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setMediaMessage("");
    setIssues([]);
    try {
      const options = {
        method: selected ? "PUT" : "POST",
        body: JSON.stringify(projectPayload(new FormData(event.currentTarget))),
      };
      const data = await apiRequest(
        selected ? `/staff/projects/${selected.id}` : "/staff/projects",
        options,
      );
      await load(data.project.id);
      setSelected(data.project);
      setIsEditing(true);
      setMessage(t.saved);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
      setIssues(requestError.issues || []);
    } finally {
      setBusy(false);
    }
  }

  async function lifecycle(action) {
    setBusy(true);
    setError("");
    setIssues([]);
    try {
      const data = await apiRequest(
        `/staff/projects/${selected.id}/${action}`,
        { method: "POST" },
      );
      setSelected(data.project);
      await load(data.project.id);
    } catch (requestError) {
      setError(
        requestError.code === "PROJECT_INCOMPLETE"
          ? t.publicationError
          : requestError.message || t.actionError,
      );
      setIssues(requestError.issues || []);
    } finally {
      setBusy(false);
    }
  }

  async function upload(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const fileInput = formElement.querySelector('input[type="file"]');
    const rawFiles = Array.from(fileInput?.files || []);
    if (!rawFiles.length) return;

    // Filter duplicate files within the selection
    const files = [];
    const seenFiles = new Set();
    for (const file of rawFiles) {
      const key = `${file.name}-${file.size}`;
      if (!seenFiles.has(key)) {
        seenFiles.add(key);
        files.push(file);
      }
    }

    for (const file of files) {
      if (file.size > maxMediaBytes) {
        setError(t.mediaTooLarge);
        return;
      }
    }
    setBusy(true);
    setError("");
    setMessage("");
    setMediaMessage("");

    const baseData = new FormData(formElement);
    const userAltAr = baseData.get("altAr")?.trim();
    const userAltEn = baseData.get("altEn")?.trim();
    const captionAr = baseData.get("captionAr") || "";
    const captionEn = baseData.get("captionEn") || "";
    const attribution = baseData.get("attribution") || "";
    const projTitleAr = selected?.translations?.ar?.title || selected.slug;
    const projTitleEn = selected?.translations?.en?.title || selected.slug;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (files.length > 1) {
          setMediaMessage(`${t.uploadingProgress} (${i + 1}/${files.length})`);
        }
        const fileData = new FormData();
        fileData.append("file", file);
        const altSuffix = files.length > 1 ? ` ${i + 1}` : "";
        fileData.append(
          "altAr",
          userAltAr
            ? `${userAltAr}${altSuffix}`
            : `${projTitleAr} - صورة ${selected.media.length + i + 1}`,
        );
        fileData.append(
          "altEn",
          userAltEn
            ? `${userAltEn}${altSuffix}`
            : `${projTitleEn} - Screen ${selected.media.length + i + 1}`,
        );
        if (captionAr) fileData.append("captionAr", captionAr);
        if (captionEn) fileData.append("captionEn", captionEn);
        if (attribution) fileData.append("attribution", attribution);

        await apiRequest(`/staff/projects/${selected.id}/media`, {
          method: "POST",
          body: fileData,
        });
      }
      formElement.reset();
      await load(selected.id);
      setMediaMessage(t.uploaded);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function uploadHeroVideo(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const fileInput = formElement.querySelector('input[type="file"]');
    const file = fileInput?.files?.[0];
    if (!file) return;
    if (file.size > maxVideoBytes) {
      setError(t.heroVideoTooLarge);
      return;
    }
    setVideoBusy(true);
    setError("");
    setVideoMessage("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await apiRequest(`/staff/projects/${selected.id}/hero-video`, {
        method: "POST",
        body: formData,
      });
      formElement.reset();
      setSelected(data.project);
      await load(data.project.id);
      setVideoMessage(t.heroVideoSaved);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setVideoBusy(false);
    }
  }

  async function removeHeroVideo() {
    setVideoBusy(true);
    setError("");
    setVideoMessage("");
    try {
      const data = await apiRequest(`/staff/projects/${selected.id}/hero-video`, {
        method: "DELETE",
      });
      setSelected(data.project);
      await load(data.project.id);
      setVideoMessage(t.heroVideoRemoved);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setVideoBusy(false);
    }
  }

  async function archiveMedia(mediaId) {
    setBusy(true);
    try {
      await apiRequest(
        `/staff/projects/${selected.id}/media/${mediaId}/archive`,
        { method: "POST" },
      );
      await load(selected.id);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function moveMedia(index, offset) {
    const ordered = [...selected.media];
    [ordered[index], ordered[index + offset]] = [
      ordered[index + offset],
      ordered[index],
    ];
    setBusy(true);
    try {
      const data = await apiRequest(
        `/staff/projects/${selected.id}/media-order`,
        {
          method: "PUT",
          body: JSON.stringify({ mediaIds: ordered.map((media) => media.id) }),
        },
      );
      setSelected(data.project);
      await load(data.project.id);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  const translation = (language) =>
    selected?.translations?.[language] || blankTranslation;
  return (
    <section className="projects-manager" id="projects">
      <div className="manager-heading">
        <div>
          <p className="mini">PORTFOLIO</p>
          <h2>{t.title}</h2>
        </div>
        <div>
          <button onClick={() => load(selected?.id)} type="button">
            <RefreshCw size={16} />
            {t.refresh}
          </button>
          <button
            className="manager-primary"
            onClick={() => {
              setSelected(null);
              setIsEditing(true);
              setMessage("");
            }}
            type="button"
          >
            <Plus size={16} />
            {t.newProject}
          </button>
        </div>
      </div>
      {error && (
        <div className="form-error" role="alert">
          <p>{error}</p>
          {issues.length > 0 && (
            <ul>
              {issues.map((issue, index) => (
                <li key={`${issue.path}-${index}`}>
                  <strong>{issue.path}</strong>: {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
      {!isEditing && (
        <div className="project-admin-grid">
          {projects.length ? (
            projects.map((project) => (
              <article className="project-admin-card" key={project.id}>
                <div>
                  <span
                    className={`project-state ${project.publicationStatus}`}
                  >
                    {t.statuses[project.publicationStatus]}
                  </span>
                  <h3>{project.translations[locale]?.title || project.slug}</h3>
                  <p>{project.translations[locale]?.summary}</p>
                </div>
                <div className="project-card-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(project);
                      setIsEditing(true);
                    }}
                  >
                    <Pencil size={15} />
                    {t.edit}
                  </button>
                  <Link
                    href={`/${locale}/staff/projects/${project.id}/preview`}
                  >
                    <Eye size={15} />
                    {t.preview}
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">{t.empty}</p>
          )}
        </div>
      )}
      {isEditing && (
        <div className="project-editor">
          <form key={selected?.id || "new"} onSubmit={save}>
            <div className="editor-top">
              <h3>{selected ? t.editProject : t.newProject}</h3>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setSelected(null);
                }}
              >
                {t.cancel}
              </button>
            </div>
            <div className="project-basics">
              <label>
                {t.slug}
                <LimitedField
                  name="slug"
                  defaultValue={selected?.slug || ""}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <label>
                {t.developmentStatus}
                <select
                  name="developmentStatus"
                  defaultValue={selected?.developmentStatus || "planning"}
                >
                  {["planning", "in-development", "completed", "on-hold"].map(
                    (status) => (
                      <option value={status} key={status}>
                        {t.statuses[status]}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  name="isFeatured"
                  defaultChecked={selected?.isFeatured}
                />
                {t.featured}
              </label>
              <label>
                {t.clientName}
                <LimitedField
                  name="clientName"
                  defaultValue={selected?.clientName || ""}
                  placeholder={t.clientNameHint}
                  maxLength={160}
                />
              </label>
              <label>
                {t.clientIndustry}
                <LimitedField
                  name="clientIndustry"
                  defaultValue={selected?.clientIndustry || ""}
                  placeholder={t.clientIndustryHint}
                  maxLength={120}
                />
              </label>
              <label>
                {t.liveUrl}
                <LimitedField
                  type="url"
                  name="liveUrl"
                  defaultValue={selected?.liveUrl || ""}
                  placeholder={t.liveUrlHint}
                  maxLength={500}
                />
              </label>
              <label>
                {t.presentationUrl}
                <LimitedField
                  type="url"
                  name="presentationUrl"
                  defaultValue={selected?.presentationUrl || ""}
                  placeholder={t.presentationUrlHint}
                  maxLength={500}
                />
              </label>
              <label>
                {t.services}
                <TagField
                  name="services"
                  defaultValue={selected?.services?.join(", ") || ""}
                  placeholder={t.commaSeparated}
                  maxItems={20}
                  messages={t}
                />
              </label>
              <label>
                {t.technologies}
                <TagField
                  name="technologies"
                  defaultValue={selected?.technologies?.join(", ") || ""}
                  placeholder={t.commaSeparated}
                  maxItems={30}
                  messages={t}
                />
              </label>
            </div>
            <div className="translation-grid">
              {["ar", "en"].map((language) => (
                <fieldset
                  key={language}
                  dir={language === "ar" ? "rtl" : "ltr"}
                >
                  <legend>{language === "ar" ? t.arabic : t.english}</legend>
                  {fields.map((field) => (
                    <label key={field}>
                      {t.fields[field]}
                      <LimitedField
                        as={
                          [
                            "summary",
                            "challenge",
                            "solution",
                            "outcome",
                            "seoDescription",
                          ].includes(field)
                            ? "textarea"
                            : "input"
                        }
                        name={`${language}.${field}`}
                        defaultValue={translation(language)[field]}
                        maxLength={fieldLimits[field]}
                        rows={
                          field === "summary" || field === "seoDescription"
                            ? 3
                            : 5
                        }
                      />
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            {!selected && (
              <p className="media-after-save">{t.mediaAfterSave}</p>
            )}
            <button className="save-project" type="submit" disabled={busy}>
              {busy ? t.saving : t.save}
            </button>
          </form>
          {selected && (
            <>
              <div className="lifecycle-actions">
                <Link href={`/${locale}/staff/projects/${selected.id}/preview`}>
                  <Eye size={16} />
                  {t.preview}
                </Link>
                {selected.publicationStatus === "draft" && (
                  <button disabled={busy} onClick={() => lifecycle("publish")}>
                    {t.publish}
                  </button>
                )}
                {selected.publicationStatus === "published" && (
                  <button
                    disabled={busy}
                    onClick={() => lifecycle("unpublish")}
                  >
                    {t.unpublish}
                  </button>
                )}
                {selected.publicationStatus !== "archived" ? (
                  <button disabled={busy} onClick={() => lifecycle("archive")}>
                    {t.archive}
                  </button>
                ) : (
                  <button disabled={busy} onClick={() => lifecycle("restore")}>
                    {t.restore}
                  </button>
                )}
              </div>
              <section className="media-editor hero-video-editor">
                <h3>{t.heroVideo}</h3>
                {videoMessage && (
                  <p className="form-success" role="status">
                    {videoMessage}
                  </p>
                )}
                {selected.heroVideo && (
                  <div className="staff-video-preview">
                    <video
                      src={selected.heroVideo.url}
                      controls
                      playsInline
                      preload="metadata"
                    />
                    <div className="staff-video-meta">
                      <span>
                        {(selected.heroVideo.byteSize / (1024 * 1024)).toFixed(2)} MB · {selected.heroVideo.mimeType}
                      </span>
                      <button
                        type="button"
                        disabled={videoBusy}
                        onClick={removeHeroVideo}
                      >
                        <Trash2 size={15} />
                        {t.removeHeroVideo}
                      </button>
                    </div>
                  </div>
                )}
                <form onSubmit={uploadHeroVideo} className="staff-video-form">
                  <label>
                    {selected.heroVideo ? t.replaceHeroVideo : t.uploadHeroVideo}
                    <input
                      name="file"
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      required
                    />
                    <small className="upload-hint">{t.heroVideoHint}</small>
                  </label>
                  <button type="submit" disabled={videoBusy}>
                    <Film size={16} />
                    {videoBusy
                      ? t.uploadingVideo
                      : selected.heroVideo
                        ? t.replaceHeroVideo
                        : t.uploadHeroVideo}
                  </button>
                </form>
              </section>
              <section className="media-editor">
                <h3>{t.media}</h3>
                {mediaMessage && (
                  <p className="form-success" role="status">
                    {mediaMessage}
                  </p>
                )}
                <form onSubmit={upload}>
                  <label>
                    {t.image}
                    <input
                      name="file"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      required
                    />
                    <small className="upload-hint">
                      {t.mediaHint} · {t.multipleUploadHint}
                    </small>
                  </label>
                  <label>
                    {t.altAr}
                    <LimitedField name="altAr" maxLength={240} />
                  </label>
                  <label>
                    {t.altEn}
                    <LimitedField name="altEn" maxLength={240} />
                  </label>
                  <label>
                    {t.captionAr}
                    <LimitedField name="captionAr" maxLength={500} />
                  </label>
                  <label>
                    {t.captionEn}
                    <LimitedField name="captionEn" maxLength={500} />
                  </label>
                  <label>
                    {t.attribution}
                    <LimitedField name="attribution" maxLength={300} />
                  </label>
                  <button type="submit" disabled={busy}>
                    <ImagePlus size={16} />
                    {busy ? t.uploading : t.upload}
                  </button>
                </form>
                <div className="media-list">
                  {selected.media.map((media, index) => (
                    <article key={media.id}>
                      <Image
                        src={media.url}
                        alt={media.altEn}
                        width={180}
                        height={110}
                        unoptimized
                      />
                      <div>
                        <strong>{media.altEn}</strong>
                        <span>{media.altAr}</span>
                      </div>
                      <div>
                        <button
                          disabled={busy || index === 0}
                          onClick={() => moveMedia(index, -1)}
                          title={t.moveUp}
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          disabled={busy || index === selected.media.length - 1}
                          onClick={() => moveMedia(index, 1)}
                          title={t.moveDown}
                        >
                          <ArrowDown size={16} />
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => archiveMedia(media.id)}
                        >
                          {t.remove}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </section>
  );
}
