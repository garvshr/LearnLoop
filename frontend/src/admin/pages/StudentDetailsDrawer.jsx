import React, { useEffect, useState } from "react";
import Icon from "../icons.jsx";
import StudentAvatar from "../components/StudentAvatar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { fetchStudentDetails } from "../api/adminApi.js";
import { formatDate } from "../utils/format.js";

function DetailItem({ label, value }) {
  return (
    <div className="admin-detail-item">
      <span className="admin-detail-label">{label}</span>
      <span className="admin-detail-value">{value}</span>
    </div>
  );
}

/**
 * Right-hand drawer with a student's full profile.
 * Chosen over a separate route so the list keeps its filters and pagination.
 */
export default function StudentDetailsDrawer({ studentId, onClose, onEditAccount }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!studentId) return undefined;

    let active = true;
    setLoading(true);
    setError("");
    setDetail(null);

    fetchStudentDetails(studentId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load this student");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [studentId, onClose]);

  if (!studentId) return null;

  const student = detail?.student;
  const stats = detail?.stats;

  return (
    <>
      <div className="admin-drawer-overlay" onClick={onClose} aria-hidden="true" />

      <aside
        className="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Student details"
      >
        <header className="admin-drawer-header">
          <h2 className="admin-drawer-title">Student details</h2>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onClose}
            aria-label="Close student details"
          >
            <Icon name="close" size={17} />
          </button>
        </header>

        <div className="admin-drawer-body">
          {loading && (
            <div className="admin-state admin-state-inline">
              <span className="admin-spinner" aria-hidden="true" />
              <p className="admin-state-text">Loading profile…</p>
            </div>
          )}

          {!loading && error && (
            <div className="admin-state admin-state-inline">
              <span className="admin-state-icon is-error">
                <Icon name="alert" size={20} />
              </span>
              <p className="admin-state-text">{error}</p>
            </div>
          )}

          {!loading && !error && student && (
            <>
              <div className="admin-drawer-profile">
                <StudentAvatar
                  name={student.name}
                  src={student.avatarUrl}
                  size="lg"
                />
                <div>
                  <h3 className="admin-drawer-name">{student.name}</h3>
                  <p className="admin-drawer-email">{student.email}</p>
                  <StatusBadge status={student.accountStatus} />
                </div>
              </div>

              <div className="admin-detail-grid">
                <DetailItem label="Registration date" value={formatDate(student.createdAt)} />
                <DetailItem label="Branch" value={student.branch} />
                <DetailItem label="Account ID" value={student.id} />
                <DetailItem label="Role" value="Student" />
                <DetailItem
                  label="Completed exchanges"
                  value={`${stats?.completedExchanges ?? 0}`}
                />
                <DetailItem
                  label="Profile"
                  value={stats?.profileComplete ? "Complete" : "Incomplete"}
                />
              </div>

              <section className="admin-drawer-section">
                <h4 className="admin-drawer-section-title">
                  Skills offered
                  <span className="admin-count-pill">
                    {stats?.teachingSkillCount ?? 0}
                  </span>
                </h4>

                {student.teachingSkills.length === 0 ? (
                  <p className="admin-muted">This student has not offered any skills yet.</p>
                ) : (
                  <ul className="admin-skill-list">
                    {student.teachingSkills.map((skill) => (
                      <li key={skill.id} className="admin-skill-item">
                        <div className="admin-skill-head">
                          <span className="admin-skill-name">{skill.name}</span>
                          <span className="admin-chip is-quiet">
                            {skill.proficiency}
                          </span>
                        </div>
                        <p className="admin-skill-meta">{skill.category}</p>
                        {skill.description && (
                          <p className="admin-skill-text">{skill.description}</p>
                        )}
                        {skill.teachingExperience && (
                          <p className="admin-skill-text is-muted">
                            Experience: {skill.teachingExperience}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="admin-drawer-section">
                <h4 className="admin-drawer-section-title">
                  Skills interested in
                  <span className="admin-count-pill">
                    {stats?.learningSkillCount ?? 0}
                  </span>
                </h4>

                {student.learningSkills.length === 0 ? (
                  <p className="admin-muted">No learning goals added yet.</p>
                ) : (
                  <div className="admin-chip-row">
                    {student.learningSkills.map((skill) => (
                      <span key={skill} className="admin-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <section className="admin-drawer-section">
                <h4 className="admin-drawer-section-title">
                  Availability
                  <span className="admin-count-pill">
                    {stats?.availabilitySlots ?? 0}
                  </span>
                </h4>

                {student.availability.length === 0 ? (
                  <p className="admin-muted">No availability slots added yet.</p>
                ) : (
                  <ul className="admin-availability-list">
                    {student.availability.map((slot) => (
                      <li key={slot.id}>
                        <span>{slot.day}</span>
                        <strong>
                          {slot.startTime} – {slot.endTime}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <p className="admin-drawer-note">
                <Icon name="clock" size={15} />
                Exchange records are not stored in the current database, so
                completed exchanges always read 0.
              </p>
            </>
          )}
        </div>

        {!loading && !error && student && (
          <footer className="admin-drawer-footer">
            <button type="button" className="admin-btn" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => onEditAccount(student.id)}
            >
              <Icon name="edit" size={16} />
              Edit account
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
