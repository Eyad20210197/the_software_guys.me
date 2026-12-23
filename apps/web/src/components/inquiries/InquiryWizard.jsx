"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import BrandLogo from "../marketing/BrandLogo.jsx";

function visible(field, answers) {
  return (
    !field.showWhen || answers[field.showWhen.field] === field.showWhen.equals
  );
}
function displayValue(field, value, text) {
  if (typeof value === "boolean") return value ? text.yes : text.no;
  return (
    field.options?.find((option) => option.value === value)?.label ||
    value ||
    text.notProvided
  );
}

export default function InquiryWizard({ locale, projectSlug, source, text }) {
  const started = useRef(false);
  const [wizard, setWizard] = useState(null);
  const [draft, setDraft] = useState(null);
  const [token, setToken] = useState("");
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState([]);
  const [submitted, setSubmitted] = useState(null);
  const storageKey = `tsg-inquiry-draft-${locale}`;
  const isAr = locale === "ar";
  const languageHref = `/${isAr ? "en" : "ar"}/start-project${projectSlug ? `?project=${encodeURIComponent(projectSlug)}` : ""}`;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function initialize() {
      try {
        const wizardData = await apiRequest(`/inquiry-wizard?locale=${locale}`);
        setWizard(wizardData.wizard);
        const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (saved?.id && saved?.token) {
          try {
            const recovered = await apiRequest(`/inquiry-drafts/${saved.id}`, {
              headers: { "X-Inquiry-Draft-Token": saved.token },
            });
            setDraft(recovered.draft);
            setToken(saved.token);
            const recoveredAnswers = { ...(recovered.draft.answers || {}) };
            delete recoveredAnswers.budgetRange;
            setAnswers(recoveredAnswers);
            setStep(Math.min(saved.step || 0, wizardData.wizard.steps.length));
            return;
          } catch {
            localStorage.removeItem(storageKey);
          }
        }
        const created = await apiRequest("/inquiry-drafts", {
          method: "POST",
          body: JSON.stringify({
            locale,
            ...(projectSlug ? { projectSlug } : {}),
            source: { ...source, referrer: document.referrer },
          }),
        });
        setDraft(created.draft);
        setToken(created.token);
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            id: created.draft.id,
            token: created.token,
            step: 0,
          }),
        );
      } catch (value) {
        setError(value.message || text.loadError);
      }
    }
    initialize();
  }, [locale, projectSlug, source, storageKey, text.loadError]);

  useEffect(() => {
    if (!draft || !token) return;
    const timeout = setTimeout(async () => {
      try {
        setSaveState(text.saving);
        await apiRequest(`/inquiry-drafts/${draft.id}`, {
          method: "PUT",
          headers: { "X-Inquiry-Draft-Token": token },
          body: JSON.stringify({ answers, source }),
        });
        localStorage.setItem(
          storageKey,
          JSON.stringify({ id: draft.id, token, step }),
        );
        setSaveState(text.saved);
      } catch {
        setSaveState(text.saveFailed);
      }
    }, 600);
    return () => clearTimeout(timeout);
  }, [
    answers,
    draft,
    source,
    step,
    storageKey,
    text.saveFailed,
    text.saved,
    text.saving,
    token,
  ]);

  function update(id, value) {
    setAnswers((current) => ({ ...current, [id]: value }));
    setError("");
    setIssues([]);
  }
  async function next(event) {
    event.preventDefault();
    setStep((value) => value + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function back() {
    setStep((value) => Math.max(0, value - 1));
  }
  async function submit() {
    setBusy(true);
    setError("");
    setIssues([]);
    try {
      const result = await apiRequest(`/inquiry-drafts/${draft.id}/submit`, {
        method: "POST",
        headers: { "X-Inquiry-Draft-Token": token },
        body: JSON.stringify({ answers }),
      });
      localStorage.removeItem(storageKey);
      setSubmitted(result.inquiry);
    } catch (value) {
      setError(value.message || text.submitError);
      setIssues(value.issues || []);
    } finally {
      setBusy(false);
    }
  }

  if (error && !wizard)
    return (
      <main className="tsg-state-page">
        <div className="tsg-state-card">
          <div className="tsg-state-mascot">
            <Image
              src="/assets/tsg-mascot.png"
              alt="The Software Guys mascot"
              width={108}
              height={144}
            />
          </div>
          <p className="tsg-eyebrow-dark">{text.eyebrow}</p>
          <h1>{isAr ? "تواصل معنا مباشرة" : "Reach us directly."}</h1>
          <p className="tsg-state-copy">{error}</p>
          <div className="tsg-state-actions">
            <a
              className="tsg-btn tsg-btn-blue"
              href="mailto:softwareguys.support@gmail.com"
            >
              {isAr ? "راسلنا عبر البريد" : "Email our team"}
            </a>
            <Link className="tsg-btn tsg-btn-outline" href={`/${locale}`}>
              {text.home}
            </Link>
          </div>
        </div>
      </main>
    );

  if (!wizard || !draft)
    return (
      <main className="inquiry-state">
        <LoaderCircle className="spin" aria-label={text.loading} />
      </main>
    );

  if (submitted)
    return (
      <main className="tsg-state-page">
        <section className="tsg-state-card is-success">
          <div className="tsg-success-badge">
            <Check size={32} />
          </div>
          <p className="tsg-eyebrow-blue">{text.successLabel}</p>
          <h1>{text.successTitle}</h1>
          <p className="tsg-state-copy">{text.successText}</p>
          <div className="tsg-state-actions">
            <Link className="tsg-btn tsg-btn-blue" href={`/${locale}`}>
              {text.home}
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
    );

  const reviewing = step === wizard.steps.length;
  const currentStep = wizard.steps[step];
  const progress = reviewing
    ? 100
    : Math.round(((step + 1) / (wizard.steps.length + 1)) * 100);
  const fieldLabels = Object.fromEntries(
    wizard.steps
      .flatMap((item) => item.fields)
      .map((field) => [field.id, field.label]),
  );
  const isRequired = (field) =>
    Boolean(
      field.required ||
        (field.id === "email" && answers.preferredContact === "email"),
    );

  return (
    <main className="inquiry-page tsg-inquiry-studio">
      <header className="tsg-subpage-header">
        <div className="tsg-shell tsg-subpage-header-inner">
          <Link href={`/${locale}`} aria-label={text.home}>
            <BrandLogo variant="dark" compact />
          </Link>
          <span className="tsg-draft-status">
            {saveState || text.privateDraft}
          </span>
          <Link
            className="tsg-lang-pill is-light-surface"
            href={languageHref}
          >
            {isAr ? "EN" : "العربية"}
          </Link>
        </div>
      </header>

      <section className="inquiry-shell">
        <div className="inquiry-progress">
          <span>
            {reviewing
              ? text.review
              : `${text.step} ${step + 1} / ${wizard.steps.length}`}
          </span>
          <div>
            <i style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="inquiry-title">
          <p>{text.eyebrow}</p>
          <h1>{reviewing ? text.reviewTitle : text.title}</h1>
          <p>{reviewing ? text.reviewIntro : text.intro}</p>
        </div>

        {text.mascotNote && !reviewing && (
          <div className="tsg-wizard-tip">
            <Image
              src="/assets/tsg-mascot.png"
              alt=""
              width={44}
              height={58}
              aria-hidden="true"
            />
            <p>{text.mascotNote}</p>
          </div>
        )}

        {error && (
          <div className="form-error" role="alert">
            <p>{error}</p>
            {issues.length > 0 && (
              <ul>
                {issues.map((issue) => (
                  <li key={issue.path}>
                    {fieldLabels[issue.path] || issue.path}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!reviewing ? (
          <form className="inquiry-form tsg-wizard-card" onSubmit={next}>
            {currentStep.fields
              .filter((field) => visible(field, answers))
              .map((field) => {
                const required = isRequired(field);
                return (
                <div
                  className={`wizard-field ${field.type === "honeypot" ? "wizard-honeypot" : ""}`}
                  key={field.id}
                >
                  {field.type !== "checkbox" && field.type !== "honeypot" && (
                    <label>
                      {field.label}
                      {required && <span aria-hidden="true"> *</span>}
                    </label>
                  )}
                  {field.type === "choice" && (
                    <div className="choice-grid">
                      {field.options.map((option) => (
                        <label
                          className={
                            answers[field.id] === option.value ? "selected" : ""
                          }
                          key={option.value}
                        >
                          <input
                            type="radio"
                            name={field.id}
                            value={option.value}
                            checked={answers[field.id] === option.value}
                            onChange={() => update(field.id, option.value)}
                            required={required}
                          />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {field.type === "textarea" && (
                    <textarea
                      value={answers[field.id] || ""}
                      onChange={(event) => update(field.id, event.target.value)}
                      required={required}
                      maxLength={field.maxLength}
                      minLength={20}
                      rows={6}
                    />
                  )}
                  {["text", "email", "tel", "honeypot"].includes(
                    field.type,
                  ) && (
                    <input
                      type={field.type === "honeypot" ? "text" : field.type}
                      value={answers[field.id] || ""}
                      onChange={(event) => update(field.id, event.target.value)}
                      required={required}
                      maxLength={field.maxLength || 500}
                      inputMode={field.type === "tel" ? "tel" : undefined}
                      dir={
                        field.type === "tel" || field.type === "email"
                          ? "ltr"
                          : undefined
                      }
                      autoComplete={
                        field.type === "honeypot"
                          ? "off"
                          : field.id === "contactName"
                            ? "name"
                            : field.id === "phone"
                              ? "tel"
                              : field.id
                      }
                      tabIndex={field.type === "honeypot" ? -1 : undefined}
                    />
                  )}
                  {field.type === "checkbox" && (
                    <label className="wizard-check">
                      <input
                        type="checkbox"
                        checked={answers[field.id] === true}
                        onChange={(event) =>
                          update(field.id, event.target.checked)
                        }
                        required={required}
                      />
                      <span>{field.label}</span>
                    </label>
                  )}
                </div>
                );
              })}
            <div className="wizard-actions">
              {step > 0 && (
                <button type="button" className="wizard-back" onClick={back}>
                  <ArrowLeft size={17} />
                  {text.back}
                </button>
              )}
              <button type="submit" className="wizard-next">
                {step === wizard.steps.length - 1 ? text.review : text.next}
                <ArrowRight size={17} />
              </button>
            </div>
          </form>
        ) : (
          <section className="inquiry-review tsg-wizard-card">
            {wizard.steps
              .flatMap((item) => item.fields)
              .filter(
                (field) =>
                  field.type !== "honeypot" &&
                  visible(field, answers) &&
                  answers[field.id] !== "" &&
                  answers[field.id] !== undefined,
              )
              .map((field) => (
                <article key={field.id}>
                  <span>{field.label}</span>
                  <p>{displayValue(field, answers[field.id], text)}</p>
                </article>
              ))}
            <div className="wizard-actions">
              <button type="button" className="wizard-back" onClick={back}>
                <ArrowLeft size={17} />
                {text.edit}
              </button>
              <button
                type="button"
                className="wizard-next"
                onClick={submit}
                disabled={busy}
              >
                {busy ? text.submitting : text.submit}
                <Check size={17} />
              </button>
            </div>
          </section>
        )}

        <button
          className="start-over"
          type="button"
          onClick={() => {
            localStorage.removeItem(storageKey);
            window.location.reload();
          }}
        >
          <RotateCcw size={14} />
          {text.startOver}
        </button>
      </section>
    </main>
  );
}
