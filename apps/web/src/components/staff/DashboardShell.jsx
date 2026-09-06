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
  Menu,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";
import TeamManagement from "./TeamManagement.jsx";
import ProjectsManagement from "./ProjectsManagement.jsx";
import SalesWorkspace from "./SalesWorkspace.jsx";
import ContentManagement from "./ContentManagement.jsx";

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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    apiRequest("/auth/session")
      .then((data) => {
        setUser(data.user);
        setIsLoading(false);
      })
      .catch(() => router.replace(`/${locale}/staff/sign-in`));
  }, [locale, router]);

  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 900px)");
    const syncSidebar = (event) => setIsSidebarOpen(!event.matches);

    setIsSidebarOpen(!mobileViewport.matches);
    mobileViewport.addEventListener("change", syncSidebar);
    return () => mobileViewport.removeEventListener("change", syncSidebar);
  }, []);

  function closeMobileSidebar() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      setIsSidebarOpen(false);
    }
  }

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
    <main
      className={`dashboard-page ${isSidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
    >
      <button
        className="sidebar-open-button"
        type="button"
        onClick={() => setIsSidebarOpen(true)}
        aria-label={dictionary.dashboard.openNavigation}
        aria-controls="dashboard-navigation"
        aria-expanded={isSidebarOpen}
      >
        <Menu size={21} />
      </button>
      <aside className="dashboard-sidebar" id="dashboard-navigation">
        <div className="sidebar-brand-row">
          <Link className="dashboard-wordmark" href={`/${locale}`}>
            THE SOFTWARE
            <br />
            GUYS
          </Link>
          <button
            className="sidebar-close-button"
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label={dictionary.dashboard.closeNavigation}
            aria-controls="dashboard-navigation"
            aria-expanded={isSidebarOpen}
          >
            <X size={20} />
          </button>
        </div>
        <nav>
          {items.map((item) => {
            const Icon = icons[item];
            const isAvailable =
              item === "overview" ||
              (item === "projects" &&
                ["platform-admin", "marketing-manager"].includes(user.role)) ||
              (item === "inquiries" &&
                ["platform-admin", "sales-manager"].includes(user.role)) ||
              (item === "sales" &&
                ["platform-admin", "sales-manager", "sales-employee"].includes(
                  user.role,
                )) ||
              (item === "content" &&
                ["platform-admin", "marketing-manager"].includes(user.role)) ||
              (user.role === "platform-admin" && item === "users");
            return isAvailable ? (
              <a
                href={`#${item}`}
                key={item}
                onClick={closeMobileSidebar}
              >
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
      {isSidebarOpen && (
        <button
          className="sidebar-scrim"
          type="button"
          tabIndex={-1}
          aria-label={dictionary.dashboard.closeNavigation}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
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
        {["platform-admin", "sales-manager", "sales-employee"].includes(
          user.role,
        ) && (
          <SalesWorkspace locale={locale} text={dictionary.sales} user={user} />
        )}
        {user.role === "platform-admin" && (
          <TeamManagement locale={locale} dictionary={dictionary} />
        )}
        {["platform-admin", "marketing-manager"].includes(user.role) && (
          <ContentManagement text={dictionary.content} />
        )}
      </section>
    </main>
  );
}
