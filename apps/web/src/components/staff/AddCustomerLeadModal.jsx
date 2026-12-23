"use client";

import { LoaderCircle, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const PROJECT_TYPE_OPTIONS = [
  "website",
  "web-app",
  "mobile-app",
  "ecommerce",
  "automation",
  "other",
];

const TIMELINE_OPTIONS = [
  "asap",
  "one-three-months",
  "three-six-months",
  "exploring",
];

const initialForm = {
  recordType: "lead",
  contactName: "",
  phone: "",
  email: "",
  company: "",
  projectType: "",
  otherProjectType: "",
  summary: "",
  timeline: "",
  assigneeId: "",
};

function formatLeadApiError(value, text) {
  if (Array.isArray(value?.issues) && value.issues.length) {
    const details = value.issues
      .map((issue) => {
        if (issue.path === "phone" && text.rowIssues?.phone) {
          return text.rowIssues.phone;
        }
        if (issue.path === "email" && text.rowIssues?.email) {
          return text.rowIssues.email;
        }
        if (issue.path === "contactName" && text.rowIssues?.name) {
          return text.rowIssues.name;
        }
        return issue.message;
      })
      .filter(Boolean);
    if (details.length) return details.join(" · ");
  }
  return value?.message || text.actionError;
}

export default function AddCustomerLeadModal({
  locale,
  text,
  manager,
  assignees,
  onClose,
  onCreated,
}) {
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = {
        recordType: form.recordType,
        contactName: form.contactName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        company: form.company.trim() || null,
        projectType: form.projectType || null,
        otherProjectType:
          form.projectType === "other"
            ? form.otherProjectType.trim() || null
            : null,
        summary: form.summary.trim() || null,
        timeline: form.timeline || null,
        locale,
        ...(manager && form.assigneeId ? { assigneeId: form.assigneeId } : {}),
      };
      const result = await apiRequest("/staff/sales/leads", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      onCreated(result);
    } catch (value) {
      setError(formatLeadApiError(value, text));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="sales-modal-backdrop sales-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="sales-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-lead-modal-title"
      >
        <header className="sales-dialog-header">
          <div>
            <h2 id="add-lead-modal-title">
              <UserPlus size={20} />
              {text.addContact}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={text.close}
          >
            <X size={20} />
          </button>
        </header>

        <form
          id="add-customer-lead-form"
          className="sales-dialog-form"
          onSubmit={submit}
        >
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="sales-segment" role="radiogroup" aria-label={text.recordTypeLabel}>
            {["lead", "customer"].map((type) => (
              <label
                key={type}
                className={form.recordType === type ? "active" : ""}
              >
                <input
                  type="radio"
                  name="recordType"
                  value={type}
                  checked={form.recordType === type}
                  onChange={() => update("recordType", type)}
                />
                <span>{text.recordTypes[type]}</span>
              </label>
            ))}
          </div>

          <div className="sales-form-grid">
            <label>
              <span>
                {text.name} <em aria-hidden="true">*</em>
              </span>
              <input
                required
                maxLength={120}
                value={form.contactName}
                onChange={(event) => update("contactName", event.target.value)}
                placeholder={text.namePlaceholder}
              />
            </label>
            <label>
              <span>
                {text.phone} <em aria-hidden="true">*</em>
              </span>
              <input
                type="tel"
                inputMode="tel"
                dir="ltr"
                required
                maxLength={40}
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder={text.phonePlaceholder}
              />
            </label>
            <label>
              <span>{text.emailOptional}</span>
              <input
                type="email"
                dir="ltr"
                maxLength={320}
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder={text.emailPlaceholder}
              />
            </label>
            <label>
              <span>{text.company}</span>
              <input
                maxLength={160}
                value={form.company}
                onChange={(event) => update("company", event.target.value)}
                placeholder={text.companyPlaceholder}
              />
            </label>
          </div>

          <fieldset className="sales-optional-group">
            <legend>{text.wantsLabel}</legend>
            <div className="sales-form-grid">
              <label>
                <span>{text.projectType}</span>
                <select
                  value={form.projectType}
                  onChange={(event) =>
                    update("projectType", event.target.value)
                  }
                >
                  <option value="">{text.notSpecified}</option>
                  {PROJECT_TYPE_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {text.projectTypes[value]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>{text.timeline}</span>
                <select
                  value={form.timeline}
                  onChange={(event) => update("timeline", event.target.value)}
                >
                  <option value="">{text.notSpecified}</option>
                  {TIMELINE_OPTIONS.map((value) => (
                    <option value={value} key={value}>
                      {text.timelines[value]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {form.projectType === "other" && (
              <label>
                <span>{text.otherProjectType}</span>
                <input
                  maxLength={80}
                  value={form.otherProjectType}
                  onChange={(event) =>
                    update("otherProjectType", event.target.value)
                  }
                />
              </label>
            )}
            <label>
              <textarea
                rows={3}
                maxLength={3000}
                value={form.summary}
                onChange={(event) => update("summary", event.target.value)}
                placeholder={text.wantsPlaceholder}
              />
            </label>
          </fieldset>

          {manager ? (
            <label>
              <span>{text.chooseAssignee}</span>
              <select
                value={form.assigneeId}
                onChange={(event) => update("assigneeId", event.target.value)}
              >
                <option value="">{text.leaveUnassigned}</option>
                {assignees.map((member) => (
                  <option value={member.id} key={member.id}>
                    {member.displayName} · {text.roles[member.role] || member.role}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="sales-hint">{text.selfAssignedHint}</p>
          )}
        </form>

        <footer className="sales-dialog-actions">
          <button
            type="button"
            className="sales-btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            {text.cancel}
          </button>
          <button
            type="submit"
            form="add-customer-lead-form"
            className="sales-btn-primary"
            disabled={busy}
          >
            {busy ? <LoaderCircle className="spin" size={16} /> : <UserPlus size={16} />}
            {busy ? text.saving : text.saveContact}
          </button>
        </footer>
      </section>
    </div>
  );
}
