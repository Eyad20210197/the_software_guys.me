"use client";

import {
  ArrowRight,
  Award,
  BarChart3,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  LoaderCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api-client.js";

const actionIcons = {
  projects: FolderKanban,
  brands: Award,
  inquiries: FileText,
  sales: BriefcaseBusiness,
  users: Users,
  reports: BarChart3,
};

const publicationStates = ["draft", "published", "archived"];
const dealStages = ["discovery", "proposal", "negotiation", "won", "lost"];

export default function DashboardOverview({
  dictionary,
  items,
  locale,
  onNavigate,
  user,
}) {
  const text = dictionary.dashboardOverview;
  const managesContent = ["platform-admin", "marketing-manager"].includes(
    user.role,
  );
  const managesSales = [
    "platform-admin",
    "sales-manager",
    "sales-employee",
  ].includes(user.role);
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const requests = {};

    if (managesContent) {
      requests.projects = apiRequest("/staff/projects");
      requests.brands = apiRequest("/staff/brands");
    }
    if (managesSales) {
      requests.inquiries = apiRequest(
        "/staff/sales/inquiries?page=1&pageSize=1&archived=false",
      );
      requests.followUps = apiRequest("/staff/sales/follow-ups");
      requests.deals = apiRequest("/staff/sales/deals?archived=false");
    }
    if (user.role === "platform-admin") {
      requests.users = apiRequest("/staff/users");
    }

    const entries = Object.entries(requests);
    const results = await Promise.allSettled(entries.map(([, request]) => request));
    const nextData = {};
    let failed = false;
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        nextData[entries[index][0]] = result.value;
      } else {
        failed = true;
      }
    });
    setData(nextData);
    if (failed) setError(text.loadError);
    setLoading(false);
  }, [managesContent, managesSales, text.loadError, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  const metrics = useMemo(() => {
    const values = [];
    const projects = data.projects?.projects || [];
    const brands = data.brands?.brands || [];
    const deals = data.deals?.deals || [];

    if (managesContent) {
      values.push(
        { label: text.metrics.totalProjects, value: projects.length },
        {
          label: text.metrics.publishedProjects,
          value: projects.filter((item) => item.publicationStatus === "published")
            .length,
        },
        { label: text.metrics.totalBrands, value: brands.length },
        {
          label: text.metrics.liveBrands,
          value: brands.filter((item) => item.isPublished).length,
        },
      );
    }
    if (managesSales) {
      values.push(
        {
          label: text.metrics.activeInquiries,
          value: data.inquiries?.pagination?.total || 0,
        },
        {
          label: text.metrics.pendingFollowUps,
          value: (data.followUps?.followUps || []).filter(
            (item) => item.status === "pending",
          ).length,
        },
        { label: text.metrics.activeDeals, value: deals.length },
        {
          label: text.metrics.wonDeals,
          value: deals.filter((item) => item.stage === "won").length,
        },
      );
    }
    if (user.role === "platform-admin") {
      values.push({
        label: text.metrics.activeUsers,
        value: (data.users?.users || []).filter((item) => item.isActive).length,
      });
    }
    return values;
  }, [data, managesContent, managesSales, text.metrics, user.role]);

  const actionItems = items.filter((item) => item !== "overview");
  const analyses = [];
  if (managesContent) {
    analyses.push({
      title: text.projectActivity,
      items: publicationStates.map((state) => ({
        label: dictionary.projects.statuses[state],
        value: (data.projects?.projects || []).filter(
          (item) => item.publicationStatus === state,
        ).length,
      })),
    });
    analyses.push({
      title: text.brandsActivity,
      items: [
        {
          label: dictionary.brands.live,
          value: (data.brands?.brands || []).filter((item) => item.isPublished)
            .length,
        },
        {
          label: dictionary.brands.hidden,
          value: (data.brands?.brands || []).filter((item) => !item.isPublished)
            .length,
        },
      ],
    });
  }
  if (managesSales) {
    analyses.push({
      title: text.pipelineActivity,
      items: dealStages.map((stage) => ({
        label: dictionary.sales.stages[stage],
        value: (data.deals?.deals || []).filter((item) => item.stage === stage)
          .length,
      })),
    });
  }

  return (
    <section className="dashboard-overview" aria-labelledby="overview-title">
      <header className="overview-heading">
        <div>
          <h2 id="overview-title">{text.title}</h2>
          <p>{text.intro}</p>
        </div>
        <button type="button" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} size={17} />
          {text.refresh}
        </button>
      </header>

      <section aria-labelledby="quick-actions-title">
        <h3 id="quick-actions-title">{text.quickActions}</h3>
        <div className="overview-actions">
          {actionItems.map((item) => {
            const Icon = actionIcons[item];
            return (
              <button type="button" onClick={() => onNavigate(item)} key={item}>
                <span className="overview-action-icon"><Icon size={25} /></span>
                <span>
                  <strong>{dictionary.dashboard[item]}</strong>
                  <small>{text.actions[item]}</small>
                </span>
                <ArrowRight className="overview-action-arrow" size={19} />
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="quick-metrics-title">
        <h3 id="quick-metrics-title">{text.quickMetrics}</h3>
        {error && <p className="overview-warning">{error}</p>}
        {loading ? (
          <div className="overview-loading"><LoaderCircle className="spin" /></div>
        ) : (
          <div className="overview-metrics">
            {metrics.map((metric) => (
              <article key={metric.label}>
                <strong>{metric.value.toLocaleString(locale === "ar" ? "ar-EG" : "en-GB")}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>
        )}
      </section>

      {!loading && (
        <section aria-labelledby="analysis-title">
          <h3 id="analysis-title">{text.analysis}</h3>
          <div className="overview-analysis-grid">
            {analyses.map((group) => {
              const total = group.items.reduce((sum, item) => sum + item.value, 0);
              return (
                <article key={group.title}>
                  <h4>{group.title}</h4>
                  {group.items.map((item) => (
                    <div className="overview-analysis-row" key={item.label}>
                      <div><span>{item.label}</span><strong>{item.value}</strong></div>
                      <span className="overview-analysis-track">
                        <span style={{ width: `${total ? (item.value / total) * 100 : 0}%` }} />
                      </span>
                    </div>
                  ))}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
