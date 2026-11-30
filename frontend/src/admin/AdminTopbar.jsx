import React from "react";
import Icon from "./icons.jsx";
import { ADMIN_PROFILE } from "./navigation.js";

export default function AdminTopbar({ title, onOpenMenu }) {
  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          type="button"
          className="admin-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Icon name="menu" size={20} />
        </button>

        <div>
          <h1 className="admin-page-title">{title}</h1>
          <p className="admin-page-subtitle">LearnLoop administration</p>
        </div>
      </div>

      <div className="admin-topbar-right">
        <button
          type="button"
          className="admin-icon-btn"
          aria-label="Notifications"
          title="Notifications"
        >
          <Icon name="bell" size={19} />
          <span className="admin-notif-dot" aria-hidden="true" />
        </button>

        <span className="admin-topbar-divider" aria-hidden="true" />

        <div className="admin-profile">
          <span className="admin-avatar">{ADMIN_PROFILE.initials}</span>
          <span className="admin-profile-text">
            <span className="admin-profile-name">{ADMIN_PROFILE.name}</span>
            <span className="admin-profile-role">{ADMIN_PROFILE.role}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
