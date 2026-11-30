import React from "react";
import Icon from "../icons.jsx";
import {
  OVERVIEW_STATS,
  PLATFORM_SNAPSHOT,
  RECENT_ACTIVITY,
} from "../data/overviewData.js";

export default function OverviewPage({ onNavigate }) {
  return (
    <div className="admin-page">
      <section className="admin-welcome">
        <div>
          <p className="admin-eyebrow">Dashboard overview</p>
          <h2 className="admin-welcome-title">Welcome back, Admin</h2>
          <p className="admin-welcome-text">
            Here is a snapshot of how students are teaching, learning, and
            exchanging skills on LearnLoop today. All figures below are derived
            from the seeded project data for this stage.
          </p>
        </div>

        <span className="admin-welcome-chip">
          <Icon name="clock" size={15} />
          Seed data
        </span>
      </section>

      <section className="admin-stat-grid" aria-label="Platform statistics">
        {OVERVIEW_STATS.map((stat) => (
          <article key={stat.id} className="admin-stat-card">
            <div className="admin-stat-top">
              <span className={`admin-stat-icon tone-${stat.tone}`}>
                <Icon name={stat.icon} size={19} />
              </span>
            </div>

            <p className="admin-stat-label">{stat.label}</p>
            <p className="admin-stat-value">{stat.value}</p>
            <p className="admin-stat-note">{stat.note}</p>
          </article>
        ))}
      </section>

      <div className="admin-overview-grid">
        <section className="admin-panel">
          <header className="admin-panel-header">
            <div>
              <h3 className="admin-panel-title">Recent platform activity</h3>
              <p className="admin-panel-subtitle">
                Seeded student profiles and the skills they offer.
              </p>
            </div>
            <button
              type="button"
              className="admin-link-btn"
              onClick={() => onNavigate("activity-tracking")}
            >
              View all
            </button>
          </header>

          <ul className="admin-activity-list">
            {RECENT_ACTIVITY.map((item) => (
              <li key={item.id} className="admin-activity-item">
                <span className={`admin-activity-avatar tone-${item.tone}`}>
                  {item.initials}
                </span>
                <span className="admin-activity-body">
                  <span className="admin-activity-text">{item.text}</span>
                  <span className="admin-activity-meta">{item.meta}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="admin-panel admin-panel-compact">
          <header className="admin-panel-header">
            <div>
              <h3 className="admin-panel-title">Platform snapshot</h3>
              <p className="admin-panel-subtitle">Derived from seed data.</p>
            </div>
          </header>

          <ul className="admin-snapshot-list">
            {PLATFORM_SNAPSHOT.map((item) => (
              <li key={item.label} className="admin-snapshot-item">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>

          <div className="admin-panel-footnote">
            <Icon name="analytics" size={16} />
            <span>Analytics tools arrive in a later stage.</span>
          </div>
        </section>
      </div>
    </div>
  );
}
