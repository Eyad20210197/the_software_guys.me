"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Users,
} from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";
import TeamManagement from "./TeamManagement.jsx";
import ProjectsManagement from "./ProjectsManagement.jsx";
import InquiryInbox from "./InquiryInbox.jsx";

const navigation = {
  "platform-admin": [
    "overview",
    "projects",
    "inquiries",
    "sales",
    "content",
    "users",
  ],
  "marketing-manager": ["overview", "projects", "content"],
  "sales-manager": ["overview", "inquiries", "sales"],
  "sales-employee": ["overview", "inquiries", "sales"],
};
const icons = {
  overview: LayoutDashboard,
  projects: FolderKanban,
  inquiries: FileText,
  sales: BriefcaseBusiness,
  content: FileText,
  users: Users,
};

export default function DashboardShell({ locale, dictionary }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiRequest("/auth/session")
      .then((data) => {
        setUser(data.user);
        setIsLoading(false);
      })
      .catch(() => router.replace(`/${locale}/staff/sign-in`));
  }, [locale, router]);

  async function signOut() {
    try {
      await apiRequest("/auth/sign-out", { method: "POST" });
    } catch {
      /* The local session view still closes. */
    }
    router.replace(`/${locale}/staff/sign-in`);
  }

  if (isLoading || !user)
    return (
      <main className="dashboard-loading">
        <LoaderCircle className="spin" aria-label="Loading" />
      </main>
    );
  const items = navigation[user.role] || ["overview"];
  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-wordmark" href={`/${locale}`}>
          THE SOFTWARE
          <br />
          GUYS
        </Link>
        <nav>
          {items.map((item) => {
            const Icon = icons[item];
            const isAvailable =
              item === "overview" ||
              (item === "projects" &&
                ["platform-admin", "marketing-manager"].includes(user.role)) ||
              (item === "inquiries" &&
                ["platform-admin", "sales-manager"].includes(user.role)) ||
              (user.role === "platform-admin" && item === "users");
            return isAvailable ? (
              <a href={`#${item}`} key={item}>
                <Icon size={18} />
                {dictionary.dashboard[item]}
              </a>
            ) : (
              <span className="nav-disabled" aria-disabled="true" key={item}>
                <Icon size={18} />
                {dictionary.dashboard[item]}
              </span>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <Link href={`/${locale === "ar" ? "en" : "ar"}/staff`}>
            {dictionary.languageName}
          </Link>
          <button type="button" onClick={signOut}>
            <LogOut size={17} />
            {dictionary.dashboard.signOut}
          </button>
        </div>
      </aside>
      <section className="dashboard-main">
        <header>
          <div>
            <p>{dictionary.dashboard.title}</p>
            <h1>
              {dictionary.dashboard.welcome}
              {locale === "ar" ? "،" : ","} {user.displayName}
            </h1>
          </div>
          <span>
            {dictionary.dashboard.signedInAs} {dictionary.roles[user.role]}
          </span>
        </header>
        <div className="phase-placeholder" id="overview">
          <LayoutDashboard size={28} />
          <h2>{dictionary.dashboard.overview}</h2>
          <p>{dictionary.dashboard.unavailable}</p>
        </div>
        {["platform-admin", "marketing-manager"].includes(user.role) && (
          <ProjectsManagement locale={locale} dictionary={dictionary} />
        )}
        {["platform-admin", "sales-manager"].includes(user.role) && (
          <InquiryInbox locale={locale} text={dictionary.inquiry} />
        )}
        {user.role === "platform-admin" && (
          <TeamManagement locale={locale} dictionary={dictionary} />
        )}
      </section>
    </main>
  );
}
