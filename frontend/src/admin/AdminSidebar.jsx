import React from "react";
import Icon from "./icons.jsx";
import { NAV_SECTIONS } from "./navigation.js";

export default function AdminSidebar({
  activeSection,
  collapsed,
  mobileOpen,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}) {
  return (
    <>
      <div
        className={`admin-sidebar-overlay ${mobileOpen ? "is-visible" : ""}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`admin-sidebar ${collapsed ? "is-collapsed" : ""} ${
          mobileOpen ? "is-open" : ""
        }`}
      >
        <div className="admin-brand">
          <span className="admin-brand-mark">
            <Icon name="brand" size={20} />
          </span>
          <span className="admin-brand-text">
            LearnLoop
            <span className="admin-brand-tag">Admin</span>
          </span>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          <p className="admin-nav-label">Manage</p>

          {NAV_SECTIONS.map((section) => {
            const isActive = section.id === activeSection;

            return (
              <button
                key={section.id}
                type="button"
                className={`admin-nav-item ${isActive ? "is-active" : ""}`}
                onClick={() => onNavigate(section.id)}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? section.label : undefined}
              >
                <span className="admin-nav-icon">
                  <Icon name={section.icon} size={18} />
                </span>
                <span className="admin-nav-text">{section.label}</span>
                {isActive && <span className="admin-nav-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name={collapsed ? "chevronRight" : "chevronLeft"} size={17} />
            <span className="admin-nav-text">Collapse</span>
          </button>

          <button
            type="button"
            className="admin-logout-btn"
            onClick={onLogout}
            title="Log out"
          >
            <Icon name="logout" size={18} />
            <span className="admin-nav-text">Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
