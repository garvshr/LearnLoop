import React, { useEffect, useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import AdminTopbar from "./AdminTopbar.jsx";
import Icon from "./icons.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import StudentsPage from "./pages/StudentsPage.jsx";
import UserManagementPage from "./pages/UserManagementPage.jsx";
import SectionPlaceholder from "./pages/SectionPlaceholder.jsx";
import { getSection, readSectionFromHash } from "./navigation.js";
import { apiRequest, setToken } from "../api/client.js";
import "./admin.css";

const COLLAPSE_KEY = "learnloop_admin_sidebar_collapsed";

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState(readSectionFromHash);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === "1"
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [access, setAccess] = useState("checking"); // checking | granted | denied
  const [editingStudentId, setEditingStudentId] = useState(null);

  // Only administrator accounts may use the dashboard.
  useEffect(() => {
    let active = true;

    apiRequest("/auth/me")
      .then((data) => {
        if (!active) return;
        if (data.student?.role === "admin") {
          setAccount(data.student);
          setAccess("granted");
        } else {
          setAccess("denied");
        }
      })
      .catch(() => {
        if (active) setAccess("denied");
      });

    return () => {
      active = false;
    };
  }, []);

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

  const handleEditAccount = (studentId) => {
    setEditingStudentId(studentId);
    handleNavigate("user-management");
  };

  const section = getSection(activeSection);

  if (access !== "granted") {
    return (
      <div className="admin-access">
        <div className="admin-access-card">
          <span className="admin-brand-mark">
            <Icon name="brand" size={20} />
          </span>

          <h1 className="admin-access-title">
            {access === "checking" ? "Checking access…" : "Administrator access required"}
          </h1>

          {access === "checking" ? (
            <>
              <span className="admin-spinner" aria-hidden="true" />
              <p className="admin-access-text">
                Verifying your administrator session.
              </p>
            </>
          ) : (
            <>
              <p className="admin-access-text">
                The admin dashboard is only available to administrator accounts.
                Sign in with an administrator account to continue.
              </p>
              <div className="admin-access-actions">
                <a className="admin-btn admin-btn-primary" href="/">
                  Go to sign in
                </a>
              </div>
              {account && (
                <p className="admin-access-note">
                  Signed in as {account.name} ({account.email}).
                </p>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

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
          account={account}
          onOpenMenu={() => setMobileOpen(true)}
        />

        <main className="admin-content">
          {activeSection === "overview" && (
            <OverviewPage onNavigate={handleNavigate} />
          )}

          {activeSection === "students" && (
            <StudentsPage onEditAccount={handleEditAccount} />
          )}

          {activeSection === "user-management" && (
            <UserManagementPage initialStudentId={editingStudentId} />
          )}

          {!["overview", "students", "user-management"].includes(
            activeSection
          ) && (
            <SectionPlaceholder section={section} onNavigate={handleNavigate} />
          )}
        </main>
      </div>
    </div>
  );
}
