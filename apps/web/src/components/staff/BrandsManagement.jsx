"use client";

import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const MAX_LOGO_BYTES = 3 * 1024 * 1024;

export default function BrandsManagement({ dictionary }) {
  const t = dictionary.brands;
  const [brands, setBrands] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const data = await apiRequest("/staff/brands");
      setBrands(data.brands || []);
    } catch {
      setError(t.loadError);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const fileInput = formElement.querySelector('input[type="file"]');
    const logoFile = fileInput?.files?.[0] || null;

    if (logoFile && logoFile.size > MAX_LOGO_BYTES) {
      setError(t.logoTooLarge);
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    const payload = {
      name: String(formData.get("name") || "").trim(),
      industry: String(formData.get("industry") || "").trim(),
      href: String(formData.get("href") || "").trim(),
      isPublished: formData.get("isPublished") === "on",
    };

    try {
      const saved = await apiRequest(
        editing ? `/staff/brands/${editing.id}` : "/staff/brands",
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );

      if (logoFile) {
        const logoForm = new FormData();
        logoForm.append("file", logoFile);
        await apiRequest(`/staff/brands/${saved.brand.id}/logo`, {
          method: "POST",
          body: logoForm,
        });
      }

      formElement.reset();
      setEditing(null);
      await load();
      setMessage(t.saved);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisibility(brand) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/staff/brands/${brand.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: brand.name,
          industry: brand.industry || "",
          href: brand.href || "",
          isPublished: !brand.isPublished,
        }),
      });
      await load();
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function removeLogo(brand) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await apiRequest(`/staff/brands/${brand.id}/logo`, {
        method: "DELETE",
      });
      if (editing?.id === brand.id) setEditing(data.brand);
      await load();
      setMessage(t.logoRemoved);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function moveBrand(index, offset) {
    const ordered = [...brands];
    [ordered[index], ordered[index + offset]] = [
      ordered[index + offset],
      ordered[index],
    ];
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest("/staff/brands-order", {
        method: "PUT",
        body: JSON.stringify({ brandIds: ordered.map((item) => item.id) }),
      });
      setBrands(data.brands || ordered);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  async function deleteBrand(brand) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/staff/brands/${brand.id}`, { method: "DELETE" });
      if (editing?.id === brand.id) setEditing(null);
      await load();
      setMessage(t.deleted);
    } catch (requestError) {
      setError(requestError.message || t.actionError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="brands-manager" id="brands">
      <div className="manager-heading">
        <div>
          <p className="mini">INFINITE MARQUEE</p>
          <h2>{t.title}</h2>
          <p className="brands-intro">{t.intro}</p>
        </div>
        <div>
          <button onClick={load} type="button" disabled={busy}>
            <RefreshCw size={16} />
            {t.refresh}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setError("");
                setMessage("");
              }}
            >
              <Plus size={16} />
              {t.newBrand}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="form-error" role="alert">
          <p>{error}</p>
        </div>
      )}
      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}

      <form
        key={editing?.id || "new-brand"}
        onSubmit={handleSave}
        className="brand-form"
      >
        <h3>{editing ? t.editBrand : t.addBrand}</h3>
        <div className="brand-form-grid">
          <label>
            {t.name}
            <input
              name="name"
              defaultValue={editing?.name || ""}
              placeholder={t.namePlaceholder}
              maxLength={160}
              required
            />
          </label>
          <label>
            {t.industry}
            <input
              name="industry"
              defaultValue={editing?.industry || ""}
              placeholder={t.industryPlaceholder}
              maxLength={120}
            />
          </label>
          <label>
            {t.href}
            <input
              name="href"
              defaultValue={editing?.href || ""}
              placeholder={t.hrefPlaceholder}
              maxLength={500}
            />
          </label>
          <label>
            {editing?.logo ? t.replaceLogo : t.logo}
            <input
              name="file"
              type="file"
              accept="image/png,image/svg+xml,image/webp,image/jpeg"
            />
            <small className="upload-hint">{t.logoHint}</small>
          </label>
        </div>

        <div className="brand-form-footer">
          <label className="check-label">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={editing ? editing.isPublished : true}
            />
            {t.isPublished}
          </label>

          <div className="brand-form-actions">
            {editing?.logo && (
              <button
                type="button"
                disabled={busy}
                onClick={() => removeLogo(editing)}
              >
                <Trash2 size={15} />
                {t.removeLogo}
              </button>
            )}
            {editing && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setEditing(null)}
              >
                {t.cancel}
              </button>
            )}
            <button className="manager-primary" type="submit" disabled={busy}>
              <ImagePlus size={16} />
              {busy ? t.saving : editing ? t.saveChanges : t.addBrand}
            </button>
          </div>
        </div>
      </form>

      {brands.length ? (
        <div className="brand-admin-list">
          {brands.map((brand, index) => {
            const initials = brand.name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || "")
              .join("");

            return (
              <article className="brand-admin-row" key={brand.id}>
                <div className="brand-logo-thumb">
                  {brand.logo ? (
                    <img src={brand.logo} alt={brand.name} />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <div className="brand-admin-info">
                  <div className="brand-admin-title">
                    <strong>{brand.name}</strong>
                    <span
                      className={`project-state ${brand.isPublished ? "published" : "draft"}`}
                    >
                      {brand.isPublished ? t.live : t.hidden}
                    </span>
                  </div>
                  {brand.industry && <small>{brand.industry}</small>}
                  {brand.href && <code>{brand.href}</code>}
                </div>

                <div className="brand-admin-actions">
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => moveBrand(index, -1)}
                    title={t.moveUp}
                    aria-label={t.moveUp}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === brands.length - 1}
                    onClick={() => moveBrand(index, 1)}
                    title={t.moveDown}
                    aria-label={t.moveDown}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleVisibility(brand)}
                    title={brand.isPublished ? t.hide : t.show}
                  >
                    {brand.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                    {brand.isPublished ? t.hide : t.show}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditing(brand);
                      setError("");
                      setMessage("");
                    }}
                  >
                    <Pencil size={15} />
                    {t.edit}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="brand-delete-btn"
                    onClick={() => deleteBrand(brand)}
                    title={t.delete}
                  >
                    <Trash2 size={15} />
                    {t.delete}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="empty-state">{t.empty}</p>
      )}
    </section>
  );
}
