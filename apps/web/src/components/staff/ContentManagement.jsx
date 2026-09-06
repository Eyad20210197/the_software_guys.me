"use client";

import { Archive, Pencil, Plus, RefreshCw, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const kinds = ["page", "section", "service", "product", "navigation", "setting"];
const emptyTranslation = { label: "", title: "", accent: "", summary: "", body: "", ctaLabel: "", items: [], seoTitle: "", seoDescription: "" };
const emptyItem = { kind: "section", key: "", placement: "home", sortOrder: 0, iconKey: "", href: "", translations: { ar: emptyTranslation, en: emptyTranslation } };

function payload(form) {
  const translation = (locale) => ({
    label: form.get(`${locale}.label`) || "",
    title: form.get(`${locale}.title`) || "",
    accent: form.get(`${locale}.accent`) || "",
    summary: form.get(`${locale}.summary`) || "",
    body: form.get(`${locale}.body`) || "",
    ctaLabel: form.get(`${locale}.ctaLabel`) || "",
    items: String(form.get(`${locale}.items`) || "").split("\n").map((value) => value.trim()).filter(Boolean),
    seoTitle: form.get(`${locale}.seoTitle`) || "",
    seoDescription: form.get(`${locale}.seoDescription`) || "",
  });
  return {
    kind: form.get("kind"),
    key: form.get("key"),
    placement: form.get("placement"),
    sortOrder: Number(form.get("sortOrder")),
    iconKey: form.get("iconKey") || "",
    href: form.get("href") || "",
    translations: { ar: translation("ar"), en: translation("en") },
  };
}

export default function ContentManagement({ text }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [issues, setIssues] = useState([]);

  const load = useCallback(async (selectId) => {
    setError("");
    setIssues([]);
    try {
      const data = await apiRequest("/staff/content");
      setItems(data.items);
      if (selectId) setSelected(data.items.find((item) => item.id === selectId) || null);
    } catch (value) {
      setError(value.message || text.loadError);
    }
  }, [text.loadError]);

  useEffect(() => { load(); }, [load]);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setIssues([]);
    try {
      const data = await apiRequest(selected ? `/staff/content/${selected.id}` : "/staff/content", {
        method: selected ? "PUT" : "POST",
        body: JSON.stringify(payload(new FormData(event.currentTarget))),
      });
      setSelected(data.item);
      await load(data.item.id);
      setNotice(text.saved);
    } catch (value) {
      setError(value.message || text.actionError);
      setIssues(value.issues || []);
    } finally {
      setBusy(false);
    }
  }

  async function lifecycle(action) {
    setBusy(true);
    setError("");
    setNotice("");
    setIssues([]);
    try {
      const data = await apiRequest(`/staff/content/${selected.id}/${action}`, { method: "POST" });
      setSelected(data.item);
      await load(data.item.id);
      setNotice(text[action + "ed"] || text.saved);
    } catch (value) {
      setError(value.message || text.actionError);
      setIssues(value.issues || []);
    } finally {
      setBusy(false);
    }
  }

  const current = selected || emptyItem;
  return (
    <section className="content-manager" id="content">
      <header className="content-heading">
        <div><p className="mini">CMS</p><h2>{text.title}</h2><p>{text.intro}</p></div>
        <div>
          <button type="button" onClick={() => load(selected?.id)}><RefreshCw size={16} />{text.refresh}</button>
          <button className="content-primary" type="button" onClick={() => { setSelected(null); setEditing(true); setError(""); setNotice(""); }}><Plus size={16} />{text.newItem}</button>
        </div>
      </header>
      {error && <div className="form-error" role="alert"><p>{error}</p>{!!issues.length && <ul>{issues.map((issue) => <li key={issue.path}><strong>{issue.path}</strong>: {issue.message}</li>)}</ul>}</div>}
      {notice && <p className="form-success" role="status">{notice}</p>}
      {!editing ? (
        <div className="content-grid">
          {items.map((item) => (
            <article key={item.id}>
              <span className={`project-state ${item.publicationStatus}`}>{text.statuses[item.publicationStatus]}</span>
              <small>{text.kinds[item.kind]} · {item.placement}</small>
              <h3>{item.translations.en?.title || item.key}</h3>
              <code>{item.key}</code>
              <button type="button" onClick={() => { setSelected(item); setEditing(true); }}><Pencil size={15} />{text.edit}</button>
            </article>
          ))}
        </div>
      ) : (
        <div className="content-editor">
          <div className="editor-top"><h3>{selected ? text.editItem : text.newItem}</h3><button type="button" onClick={() => { setEditing(false); setSelected(null); }}>{text.cancel}</button></div>
          <form key={selected?.id || "new"} onSubmit={save}>
            <div className="content-basics">
              <label>{text.kind}<select name="kind" defaultValue={current.kind}>{kinds.map((kind) => <option value={kind} key={kind}>{text.kinds[kind]}</option>)}</select></label>
              <label>{text.key}<input name="key" required minLength={2} maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={current.key} /></label>
              <label>{text.placement}<input name="placement" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={current.placement} /></label>
              <label>{text.order}<input name="sortOrder" type="number" min="0" max="10000" defaultValue={current.sortOrder} /></label>
              <label>{text.icon}<input name="iconKey" maxLength={40} defaultValue={current.iconKey || ""} /></label>
              <label>{text.href}<input name="href" maxLength={300} defaultValue={current.href || ""} /></label>
            </div>
            <div className="translation-grid content-translations">
              {["ar", "en"].map((locale) => {
                const value = current.translations[locale] || emptyTranslation;
                return <fieldset key={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
                  <legend>{locale === "ar" ? text.arabic : text.english}</legend>
                  <label>{text.label}<input name={`${locale}.label`} maxLength={160} defaultValue={value.label} /></label>
                  <label>{text.contentTitle}<input name={`${locale}.title`} maxLength={240} defaultValue={value.title} /></label>
                  <label>{text.accent}<input name={`${locale}.accent`} maxLength={240} defaultValue={value.accent} /></label>
                  <label>{text.summary}<textarea name={`${locale}.summary`} rows="3" maxLength={3000} defaultValue={value.summary} /></label>
                  <label>{text.body}<textarea name={`${locale}.body`} rows="7" maxLength={20000} defaultValue={value.body} /></label>
                  <label>{text.items}<textarea name={`${locale}.items`} rows="6" maxLength={7200} defaultValue={(value.items || []).join("\n")} /><small>{text.itemsHint}</small></label>
                  <label>{text.cta}<input name={`${locale}.ctaLabel`} maxLength={160} defaultValue={value.ctaLabel} /></label>
                  <label>{text.seoTitle}<input name={`${locale}.seoTitle`} maxLength={70} defaultValue={value.seoTitle} /></label>
                  <label>{text.seoDescription}<textarea name={`${locale}.seoDescription`} rows="3" maxLength={170} defaultValue={value.seoDescription} /></label>
                </fieldset>;
              })}
            </div>
            <button className="save-project" disabled={busy}>{busy ? text.saving : text.save}</button>
          </form>
          {selected && <div className="lifecycle-actions">
            {selected.publicationStatus === "draft" && <button disabled={busy} onClick={() => lifecycle("publish")}>{text.publish}</button>}
            {selected.publicationStatus === "published" && <button disabled={busy} onClick={() => lifecycle("unpublish")}>{text.unpublish}</button>}
            {selected.publicationStatus === "archived" ? <button disabled={busy} onClick={() => lifecycle("restore")}><RotateCcw size={15} />{text.restore}</button> : <button disabled={busy} onClick={() => lifecycle("archive")}><Archive size={15} />{text.archive}</button>}
          </div>}
        </div>
      )}
    </section>
  );
}
