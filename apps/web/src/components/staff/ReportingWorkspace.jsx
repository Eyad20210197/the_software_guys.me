"use client";

import { Download, LoaderCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

function isoDate(date) { return date.toISOString().slice(0, 10); }
function sum(items, key = "count") { return items.reduce((total, item) => total + Number(item[key] || 0), 0); }

export default function ReportingWorkspace({ text }) {
  const today = useMemo(() => new Date(), []);
  const [range, setRange] = useState({ from: isoDate(new Date(today.getTime() - 29 * 86400000)), to: isoDate(today) });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await apiRequest(`/staff/reports/summary?${new URLSearchParams(range)}`);
      setReport(data.report);
    } catch (value) { setError(value.message || text.loadError); }
    finally { setLoading(false); }
  }, [range, text.loadError]);
  useEffect(() => { load(); }, [load]);

  async function exportCsv() {
    setExporting(true); setError("");
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const response = await fetch(`${apiUrl}/api/v1/staff/reports/export.csv?${new URLSearchParams(range)}`, { credentials: "include" });
      if (!response.ok) throw new Error(text.exportError);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a"); link.href = url; link.download = `softwareguys-report-${range.from}-${range.to}.csv`; link.click();
      URL.revokeObjectURL(url);
    } catch (value) { setError(value.message || text.exportError); }
    finally { setExporting(false); }
  }
  const visitors = report?.visitors || [];
  const views = visitors.find((item) => item.eventName === "page_view")?.count || 0;
  const starts = visitors.find((item) => item.eventName === "inquiry_started")?.count || 0;
  const inquiries = Number(report?.inquiries?.total || 0);
  const deals = sum(report?.deals || []);
  const won = sum((report?.deals || []).filter((item) => item.stage === "won"));
  const pipeline = (report?.deals || []).reduce((items, item) => {
    const existing = items.find((value) => value.stage === item.stage);
    if (existing) existing.count += Number(item.count);
    else items.push({ stage: item.stage, count: Number(item.count) });
    return items;
  }, []);
  const groups = report ? [
    ...(report.visitors ? [{ title: text.funnel, items: [
      { label: text.pageViews, value: views }, { label: text.inquiryStarts, value: starts }, { label: text.inquiries, value: inquiries },
    ] }] : []),
    { title: text.sources, items: report.sources.map((item) => ({ label: item.source === "direct" ? text.direct : item.source, value: item.count })) },
    { title: text.pipeline, items: pipeline.map((item) => ({ label: text.stages[item.stage], value: item.count })) },
    ...(report.followUps ? [{ title: text.followUps, items: report.followUps.map((item) => ({ label: text.followUpStatuses[item.status], value: item.count })) }] : []),
  ] : [];
  return <section className="reporting-workspace">
    <header className="reporting-heading"><div><h2>{text.title}</h2><p>{text.intro}</p></div><div className="reporting-controls">
      <label>{text.from}<input type="date" value={range.from} max={range.to} onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))} /></label>
      <label>{text.to}<input type="date" value={range.to} min={range.from} max={isoDate(today)} onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))} /></label>
      <button type="button" onClick={load} disabled={loading}><RefreshCw className={loading ? "spin" : ""} size={16} />{text.apply}</button>
      <button type="button" onClick={exportCsv} disabled={exporting || !report}><Download size={16} />{text.export}</button>
    </div></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <div className="reports-loading"><LoaderCircle className="spin" /></div> : report && <>
      <p className="report-scope">{text.scopes[report.scope]}</p>
      <div className="report-metrics">
        {report.visitors && <article><strong>{views}</strong><span>{text.pageViews}</span></article>}
        <article><strong>{inquiries}</strong><span>{text.inquiries}</span></article>
        <article><strong>{deals}</strong><span>{text.deals}</span></article>
        <article><strong>{won}</strong><span>{text.wonDeals}</span></article>
        {report.inquiries.responded !== undefined && <article><strong>{Number(report.inquiries.averageResponseHours || 0).toFixed(1)}h</strong><span>{text.averageResponse}</span></article>}
      </div>
      <div className="report-groups">{groups.map((group) => { const total = sum(group.items, "value"); return <article key={group.title}><h3>{group.title}</h3>{group.items.length ? group.items.map((item) => <div className="report-row" key={`${group.title}-${item.label}`}><div><span>{item.label}</span><strong>{item.value}</strong></div><span><i style={{ width: `${total ? Number(item.value) / total * 100 : 0}%` }} /></span></div>) : <p>{text.empty}</p>}</article>; })}</div>
    </>}
  </section>;
}
