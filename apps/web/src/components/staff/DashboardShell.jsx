"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BriefcaseBusiness,
  BarChart3,
  Contact,
  FolderKanban,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";
import { unsubscribeFromPush } from "../../lib/push-notifications.js";
import TeamManagement from "./TeamManagement.jsx";
import ProjectsManagement from "./ProjectsManagement.jsx";
import SalesWorkspace from "./SalesWorkspace.jsx";
import BrandsManagement from "./BrandsManagement.jsx";
import DashboardOverview from "./DashboardOverview.jsx";
import ReportingWorkspace from "./ReportingWorkspace.jsx";
import PushNotificationControl from "./PushNotificationControl.jsx";

const navigation = {
  "platform-admin": [
    "overview",
    "projects",
    "brands",
    "customers",
    "sales",
    "users",
    "reports",
  ],
  "marketing-manager": ["overview", "projects", "brands", "reports"],
  "sales-manager": ["overview", "customers", "sales", "reports"],
  "sales-employee": ["overview", "customers", "sales", "reports"],
};
const icons = {
  overview: LayoutDashboard,
  projects: FolderKanban,
  brands: Award,
  customers: Contact,
  sales: BriefcaseBusiness,
  users: Users,
  reports: BarChart3,
};

export default function DashboardShell({ locale, dictionary }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState("overview");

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

  useEffect(() => {
    if (!user) return undefined;
    const allowed = navigation[user.role] || ["overview"];
    const syncSection = () => {
      const rawHash = window.location.hash.slice(1);
      const requested = rawHash === "inquiries" ? "customers" : rawHash;
      setActiveSection(allowed.includes(requested) ? requested : "overview");
    };
    syncSection();
    window.addEventListener("hashchange", syncSection);
    window.addEventListener("popstate", syncSection);
    return () => {
      window.removeEventListener("hashchange", syncSection);
      window.removeEventListener("popstate", syncSection);
    };
  }, [user]);

  function closeMobileSidebar() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      setIsSidebarOpen(false);
    }
  }

  function navigateTo(item) {
    if (window.location.hash !== `#${item}`) {
      window.history.pushState(null, "", `#${item}`);
    }
    setActiveSection(item);
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function signOut() {
    try {
      await unsubscribeFromPush();
    } catch {
      /* Ignore push cleanup failures on sign-out. */
    }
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
            return (
              <a
                href={`#${item}`}
                className={activeSection === item ? "active" : ""}
                aria-current={activeSection === item ? "page" : undefined}
                key={item}
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo(item);
                }}
              >
                <Icon size={18} />
                {dictionary.dashboard[item]}
              </a>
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
          <div className="dashboard-header-meta">
            <PushNotificationControl
              user={user}
              locale={locale}
              text={dictionary.dashboard.notifications}
            />
            <span className="dashboard-role-badge">
              {dictionary.dashboard.signedInAs} {dictionary.roles[user.role]}
            </span>
          </div>
        </header>
        {activeSection === "overview" && (
          <DashboardOverview
            dictionary={dictionary}
            items={items}
            locale={locale}
            onNavigate={navigateTo}
            user={user}
          />
        )}
        {activeSection === "projects" && (
          <ProjectsManagement locale={locale} dictionary={dictionary} />
        )}
        {activeSection === "brands" && (
          <BrandsManagement dictionary={dictionary} />
        )}
        {["customers", "sales"].includes(activeSection) && (
          <SalesWorkspace
            key={activeSection}
            locale={locale}
            text={dictionary.sales}
            user={user}
            initialTab={activeSection === "customers" ? "customers" : "pipeline"}
          />
        )}
        {activeSection === "users" && (
          <TeamManagement locale={locale} dictionary={dictionary} />
        )}
        {activeSection === "reports" && (
          <ReportingWorkspace text={dictionary.reporting} />
        )}
      </section>
    </main>
  );
}
