import React from "react";
import Icon from "../icons.jsx";
import { NAV_SECTIONS } from "../navigation.js";

export default function SectionPlaceholder({ section, onNavigate }) {
  return (
    <div className="admin-page">
      <section className="admin-panel admin-placeholder">
        <span className="admin-placeholder-icon">
          <Icon name={section.icon} size={26} />
        </span>

        <h2 className="admin-placeholder-title">{section.title}</h2>
        <p className="admin-placeholder-text">{section.description}</p>

        <p className="admin-placeholder-note">
          This section is part of the dashboard foundation. Its management
          tools will be built in a later stage.
        </p>

        <div className="admin-placeholder-actions">
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => onNavigate("overview")}
          >
            Back to overview
          </button>
          <button
            type="button"
            className="admin-btn"
            onClick={() => {
              const next = NAV_SECTIONS.find(
                (item) =>
                  item.id !== "overview" && item.id !== section.id
              );
              if (next) onNavigate(next.id);
            }}
          >
            Next section
          </button>
        </div>
      </section>
    </div>
  );
}
