import React, { useEffect, useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import AdminTopbar from "./AdminTopbar.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import SectionPlaceholder from "./pages/SectionPlaceholder.jsx";
import { getSection, readSectionFromHash } from "./navigation.js";
import { setToken } from "../api/client.js";
import "./admin.css";

const COLLAPSE_KEY = "learnloop_admin_sidebar_collapsed";

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState(readSectionFromHash);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === "1"
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleHashChange = () => setActiveSection(readSectionFromHash());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const handleNavigate = (sectionId) => {
    if (window.location.hash !== `#${sectionId}`) {
      window.location.hash = sectionId;
    }
    setActiveSection(sectionId);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    setToken(null);
    window.location.assign("/");
  };

  const section = getSection(activeSection);

  return (
    <div className="admin-shell">
      <AdminSidebar
        activeSection={activeSection}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onNavigate={handleNavigate}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="admin-main">
        <AdminTopbar
          title={section.title}
          onOpenMenu={() => setMobileOpen(true)}
        />

        <main className="admin-content">
          {activeSection === "overview" ? (
            <OverviewPage onNavigate={handleNavigate} />
          ) : (
            <SectionPlaceholder section={section} onNavigate={handleNavigate} />
          )}
        </main>
      </div>
    </div>
  );
}
