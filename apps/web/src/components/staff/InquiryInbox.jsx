"use client";

import { LoaderCircle, Mail, Phone, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

function formatDate(value, locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function InquiryInbox({ locale, text }) {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/staff/inquiries");
      setInquiries(data.inquiries);
    } catch {
      setError(text.inboxError);
    } finally {
      setLoading(false);
    }
  }, [text.inboxError]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="inquiry-inbox" id="inquiries">
      <header>
        <div>
          <h2>{text.inboxTitle}</h2>
          <p>{text.inboxIntro}</p>
        </div>
        <button type="button" onClick={load} disabled={loading}>
          {loading ? (
            <LoaderCircle className="spin" size={17} />
          ) : (
            <RefreshCw size={17} />
          )}
          {text.refresh}
        </button>
      </header>
      {error && <p className="form-error">{error}</p>}
      {!loading && !error && inquiries.length === 0 && (
        <p className="inquiry-inbox-empty">{text.inboxEmpty}</p>
      )}
      <div className="inquiry-inbox-list">
        {inquiries.map((inquiry) => (
          <article key={inquiry.id}>
            <div className="inquiry-inbox-heading">
              <div>
                <h3>{inquiry.contactName}</h3>
                <p>{inquiry.company || inquiry.projectType}</p>
              </div>
              <span className={`inquiry-status status-${inquiry.reviewStatus}`}>
                {text.statuses[inquiry.reviewStatus] || inquiry.reviewStatus}
              </span>
            </div>
            {inquiry.summary && (
              <p className="inquiry-summary">{inquiry.summary}</p>
            )}
            <dl>
              {inquiry.phone && (
                <div>
                  <dt>{text.phone}</dt>
                  <dd>
                    <a href={`tel:${inquiry.phone}`}>
                      <Phone size={14} />
                      {inquiry.phone}
                    </a>
                  </dd>
                </div>
              )}
              {inquiry.email && (
                <div>
                  <dt>{text.email}</dt>
                  <dd>
                    <a href={`mailto:${inquiry.email}`}>
                      <Mail size={14} />
                      {inquiry.email}
                    </a>
                  </dd>
                </div>
              )}
              {inquiry.budgetRange && (
                <div>
                  <dt>{text.budget}</dt>
                  <dd>{inquiry.budgetRange}</dd>
                </div>
              )}
              {inquiry.timeline && (
                <div>
                  <dt>{text.timeline}</dt>
                  <dd>{inquiry.timeline}</dd>
                </div>
              )}
            </dl>
            <small>
              {text.received}: {formatDate(inquiry.submittedAt, locale)}
            </small>
          </article>
        ))}
      </div>
    </section>
  );
}
