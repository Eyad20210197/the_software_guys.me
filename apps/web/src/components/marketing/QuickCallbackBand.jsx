"use client";

import { Check, LoaderCircle, PhoneCall } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import { buildWhatsAppUrl } from "../../lib/contact-links.js";
import { WhatsAppIcon } from "../icons/SocialIcons.jsx";

export default function QuickCallbackBand({ locale, text }) {
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const whatsappUrl = buildWhatsAppUrl({ locale });

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams(window.location.search);
      await apiRequest("/quick-callbacks", {
        method: "POST",
        body: JSON.stringify({
          contactName: contactName.trim(),
          phone: phone.trim(),
          ...(note.trim() ? { note: note.trim() } : {}),
          locale,
          ...(website ? { website } : {}),
          source: {
            sourcePath: window.location.pathname,
            referrer: document.referrer || undefined,
            utmSource: params.get("utm_source") || "homepage-quick-callback",
            utmMedium: params.get("utm_medium") || undefined,
            utmCampaign: params.get("utm_campaign") || undefined,
          },
        }),
      });
      setSubmitted(true);
      setContactName("");
      setPhone("");
      setNote("");
    } catch (value) {
      setError(value.message || text.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="tsg-callback-section"
      id="quick-callback"
      aria-labelledby="quick-callback-title"
    >
      <div className="tsg-shell">
        <div className="tsg-callback-card">
          <div className="tsg-callback-copy">
            <p className="tsg-eyebrow-yellow">{text.eyebrow}</p>
            <h2 id="quick-callback-title">
              {text.title} <span>{text.accent}</span>
            </h2>
            <p className="tsg-callback-lead">{text.intro}</p>
            <div className="tsg-callback-alt">
              <a
                className="tsg-btn tsg-btn-whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon size={18} />
                {text.whatsappCta}
              </a>
              <span className="tsg-callback-speed">{text.responseNote}</span>
            </div>
          </div>

          <div className="tsg-callback-form-wrap">
            {submitted ? (
              <div className="tsg-callback-success" role="status">
                <span className="tsg-callback-success-icon">
                  <Check size={24} />
                </span>
                <h3>{text.successTitle}</h3>
                <p>{text.successText}</p>
                <div className="tsg-callback-success-actions">
                  <a
                    className="tsg-btn tsg-btn-whatsapp"
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <WhatsAppIcon size={17} />
                    {text.whatsappNow}
                  </a>
                  <button
                    type="button"
                    className="tsg-callback-reset"
                    onClick={() => setSubmitted(false)}
                  >
                    {text.sendAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form className="tsg-callback-form" onSubmit={handleSubmit}>
                <div className="tsg-callback-fields">
                  <label>
                    <span>
                      {text.nameLabel} <em aria-hidden="true">*</em>
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      autoComplete="name"
                      value={contactName}
                      onChange={(event) => {
                        setContactName(event.target.value);
                        setError("");
                      }}
                      placeholder={text.namePlaceholder}
                    />
                  </label>
                  <label>
                    <span>
                      {text.phoneLabel} <em aria-hidden="true">*</em>
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      required
                      maxLength={40}
                      autoComplete="tel"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value);
                        setError("");
                      }}
                      placeholder={text.phonePlaceholder}
                    />
                  </label>
                </div>
                <label>
                  <span>{text.noteLabel}</span>
                  <input
                    type="text"
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={text.notePlaceholder}
                  />
                </label>
                <div className="tsg-callback-honeypot" aria-hidden="true">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </div>
                {error && (
                  <p className="tsg-callback-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  className="tsg-btn tsg-btn-yellow tsg-callback-submit"
                  disabled={busy}
                >
                  {busy ? (
                    <LoaderCircle className="spin" size={18} />
                  ) : (
                    <PhoneCall size={18} />
                  )}
                  {busy ? text.submitting : text.submit}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
