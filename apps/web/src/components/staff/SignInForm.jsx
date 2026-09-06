"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";

export default function SignInForm({ locale, messages }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/auth/sign-in", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      router.replace(`/${locale}/staff`);
    } catch {
      setError(messages.genericError);
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <p className="auth-eyebrow">{messages.eyebrow}</p>
      <h1>{messages.title}</h1>
      <p className="auth-description">{messages.description}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label>{messages.email}<input name="email" type="email" autoComplete="email" required maxLength={320} /></label>
      <label>{messages.password}<input name="password" type="password" autoComplete="current-password" required maxLength={200} /></label>
      <button className="auth-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? messages.submitting : messages.submit}<ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
