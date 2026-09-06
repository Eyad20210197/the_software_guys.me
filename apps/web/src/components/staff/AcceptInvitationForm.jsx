"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";

export default function AcceptInvitationForm({ locale, messages, token }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirmation")) return setError(messages.passwordMismatch);
    setIsSubmitting(true);
    try {
      await apiRequest(`/auth/invitations/${encodeURIComponent(token)}/accept`, {
        method: "POST", body: JSON.stringify({ password: form.get("password") }),
      });
      router.replace(`/${locale}/staff`);
    } catch (requestError) {
      setError(requestError.code === "INVITATION_INVALID" ? messages.invalidInvitation : requestError.message);
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <p className="auth-eyebrow">{messages.eyebrow}</p>
      <h1>{messages.acceptTitle}</h1>
      <p className="auth-description">{messages.acceptDescription}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label>{messages.password}<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={200} required /></label>
      <label>{messages.confirmPassword}<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={200} required /></label>
      <button className="auth-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? messages.accepting : messages.accept}<ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
