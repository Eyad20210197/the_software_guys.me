"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function AnalyticsTracker({ locale }) {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.includes("/staff")) return;
    let anonymousId = window.sessionStorage.getItem("tsg_analytics_session");
    if (!anonymousId) {
      anonymousId = crypto.randomUUID();
      window.sessionStorage.setItem("tsg_analytics_session", anonymousId);
    }
    const params = new URLSearchParams(window.location.search);
    const base = {
      locale, path: pathname, referrer: document.referrer || undefined, anonymousId,
      utmSource: params.get("utm_source") || undefined,
      utmMedium: params.get("utm_medium") || undefined,
      utmCampaign: params.get("utm_campaign") || undefined,
    };
    const names = ["page_view"];
    if (pathname.endsWith("/start-project")) names.push("inquiry_started");
    if (pathname.includes("/work/")) names.push("project_view");
    for (const eventName of names) {
      fetch(`${API_URL}/api/v1/analytics/events`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...base, eventName }), keepalive: true,
      }).catch(() => {});
    }
  }, [locale, pathname]);
  return null;
}

