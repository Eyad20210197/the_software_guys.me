"use client";

import { Check, LoaderCircle, Phone, PhoneCall, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "../../lib/api-client.js";
import {
  buildWhatsAppUrl,
  STUDIO_PHONE_DISPLAY,
  STUDIO_PHONE_TEL,
} from "../../lib/contact-links.js";
import { WhatsAppIcon } from "../icons/SocialIcons.jsx";

export default function FloatingContactWidget({ locale, text }) {
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("menu");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (pathname.includes("/staff") || pathname.endsWith("/start-project")) {
    return null;
  }

  const whatsappUrl = buildWhatsAppUrl({ locale, pathname });

  async function submitCallback(event) {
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
            sourcePath: pathname,
            referrer: document.referrer || undefined,
            utmSource: params.get("utm_source") || "floating-quick-callback",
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
    <div className="tsg-float-contact">
      {open && (
        <section
          className="tsg-float-panel"
          role="dialog"
          aria-label={text.widgetTitle}
        >
          <header className="tsg-float-panel-head">
            <div>
              <strong>{text.widgetTitle}</strong>
              <p>{text.responseNote}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setMode("menu");
              }}
              aria-label={text.close}
            >
              <X size={18} />
            </button>
          </header>

          {mode === "menu" ? (
            <div className="tsg-float-options">
              <a
                className="tsg-float-option is-whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
              >
                <span className="tsg-float-option-icon">
                  <WhatsAppIcon size={19} />
                </span>
                <span>
                  <strong>{text.whatsappCta}</strong>
                  <small>{text.whatsappHint}</small>
                </span>
              </a>

              <button
                type="button"
                className="tsg-float-option is-callback"
                onClick={() => {
                  setSubmitted(false);
                  setError("");
                  setMode("callback");
                }}
              >
                <span className="tsg-float-option-icon">
                  <PhoneCall size={19} />
                </span>
                <span>
                  <strong>{text.callbackOption}</strong>
                  <small>{text.callbackOptionHint}</small>
                </span>
              </button>

              <a className="tsg-float-option is-call" href={STUDIO_PHONE_TEL}>
                <span className="tsg-float-option-icon">
                  <Phone size={18} />
                </span>
                <span>
                  <strong>{text.callDirect}</strong>
                  <small dir="ltr">{STUDIO_PHONE_DISPLAY}</small>
                </span>
              </a>
            </div>
          ) : submitted ? (
            <div className="tsg-float-success" role="status">
              <span className="tsg-callback-success-icon">
                <Check size={20} />
              </span>
              <strong>{text.successTitle}</strong>
              <p>{text.successText}</p>
              <a
                className="tsg-btn tsg-btn-whatsapp tsg-float-full-btn"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon size={16} />
                {text.whatsappNow}
              </a>
            </div>
          ) : (
            <form className="tsg-float-form" onSubmit={submitCallback}>
              <label>
                <span>{text.nameLabel} *</span>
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
                <span>{text.phoneLabel} *</span>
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
              <div className="tsg-float-form-actions">
                <button
                  type="button"
                  className="tsg-float-back"
                  onClick={() => setMode("menu")}
                  disabled={busy}
                >
                  {text.back}
                </button>
                <button
                  type="submit"
                  className="tsg-btn tsg-btn-blue tsg-float-submit"
                  disabled={busy}
                >
                  {busy ? (
                    <LoaderCircle className="spin" size={16} />
                  ) : (
                    <PhoneCall size={16} />
                  )}
                  {busy ? text.submitting : text.submit}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="tsg-float-bar">
        <a
          className="tsg-float-wa-pill"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={text.whatsappCta}
        >
          <WhatsAppIcon size={20} />
          <span>{text.whatsappShort}</span>
        </a>
        <button
          type="button"
          className={`tsg-float-cb-btn ${open ? "is-open" : ""}`}
          onClick={() => {
            if (open) {
              setOpen(false);
              setMode("menu");
            } else {
              setOpen(true);
              setMode("menu");
            }
          }}
          aria-expanded={open}
          aria-label={text.callbackOption}
        >
          {open ? <X size={19} /> : <PhoneCall size={18} />}
        </button>
      </div>
    </div>
  );
}
