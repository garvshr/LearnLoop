
import React, { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client.js";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDate = (value) => {
  if (!value) return "Date not set";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function SessionsPage({ currentStudent }) {
  const [sessions, setSessions] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [tab, setTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [teacherId, setTeacherId] = useState("");
  const [skillName, setSkillName] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState("60");

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      apiRequest("/sessions"),
      apiRequest("/matches"),
    ]);

    if (results[0].status === "fulfilled") {
      setSessions(results[0].value.sessions || []);
    } else {
      setError(results[0].reason?.message || "Could not load sessions.");
    }

    if (results[1].status === "fulfilled") {
      setMatches(results[1].value.matches || []);
    } else {
      setError((previous) =>
        previous
          ? `${previous} Student matches could not be loaded.`
          : "Student matches could not be loaded."
      );
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const selectedTeacher = matches.find(
    (student) => student.id === teacherId
  );

const availableSkills = selectedTeacher?.matchedSkills || [];

  const incoming = sessions.filter(
  (session) =>
    session.teacherId === currentStudent.id &&
    session.status === "Pending" &&
    session.decision !== "Rejected"
);

const outgoing = sessions.filter(
  (session) =>
    session.learnerId === currentStudent.id &&
    session.status === "Pending" &&
    session.decision !== "Rejected"
);

const upcoming = sessions.filter(
  (session) =>
    session.status === "Accepted" &&
    session.date >= today()
);

const completed = sessions.filter(
  (session) => session.status === "Completed"
);

const cancelled = sessions.filter(
  (session) => session.status === "Cancelled"
);

  const pendingCount = sessions.filter(
    (session) => session.status === "Pending" && session.decision !== "Rejected"
  ).length;

  const upcomingCount = sessions.filter(
    (session) =>
      session.status === "Accepted" && session.date >= today()
  ).length;

  const completedCount = sessions.filter(
    (session) => session.status === "Completed"
  ).length;

  const rejected = (session) =>
    session.decision === "Rejected";

  const visibleSessions = useMemo(() => {
    let result = sessions;

if (tab === "incoming") {
  result = result.filter(
    (session) =>
      session.teacherId === currentStudent.id &&
      session.status === "Pending" &&
      session.decision !== "Rejected"
  );
} else if (tab === "outgoing") {
  result = result.filter(
    (session) =>
      session.learnerId === currentStudent.id &&
      session.status === "Pending" &&
      session.decision !== "Rejected"
  );
} else if (tab === "upcoming") {
  result = result.filter(
    (session) =>
      session.status === "Accepted" &&
      session.date >= today()
  );
} else if (tab === "completed") {
  result = result.filter(
    (session) => session.status === "Completed"
  );
} else if (tab === "cancelled") {
  result = result.filter(
    (session) => session.status === "Cancelled"
  );
}


    if (statusFilter !== "All") {
      result = result.filter((session) => {
        if (statusFilter === "Rejected") return rejected(session);
        return session.status === statusFilter;
      });
    }

    if (search.trim()) {
      const query = search.toLowerCase();
      result = result.filter((session) =>
        [
          session.skillName,
          session.teacherName,
          session.learnerName,
        ].some((value) => value?.toLowerCase().includes(query))
      );
    }

    return [...result].sort(
      (a, b) =>
        `${b.date}${b.startTime}`.localeCompare(
          `${a.date}${a.startTime}`
        )
    );
  }, [sessions, tab, statusFilter, search, currentStudent.id]);

  async function handleBooking(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!teacherId || !skillName || !date || !startTime) {
      setError("Please complete all booking fields.");
      return;
    }

    setSubmitting(true);

    try {
      await apiRequest("/sessions", {
        method: "POST",
        body: JSON.stringify({
          teacherId,
          skillName,
          date,
          startTime,
          duration: Number(duration),
        }),
      });

      setMessage("Your session request has been sent!");
      setTeacherId("");
      setSkillName("");
      setDate("");
      setStartTime("");
      setDuration("60");
      setTab("outgoing");
      setStatusFilter("All");
      await loadData(false);
    } catch (err) {
      setError(err.message || "Booking failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function respondToSession(sessionId, action) {
    setBusyId(sessionId);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest(
        `/sessions/${sessionId}/respond`,
        {
          method: "PATCH",
          body: JSON.stringify({ action }),
        }
      );

      setMessage(result.message || "Request updated successfully.");
      await loadData(false);
    } catch (err) {
      setError(err.message || "Could not update request.");
    } finally {
      setBusyId("");
    }
  }

  async function cancelSession(sessionId) {
    const reason = window.prompt(
      "Please enter the reason for cancelling this session:"
    );

    if (!reason?.trim()) return;

    setBusyId(sessionId);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest(
        `/sessions/${sessionId}/cancel`,
        {
          method: "PATCH",
          body: JSON.stringify({ reason: reason.trim() }),
        }
      );

      setMessage(result.message || "Session cancelled.");
      await loadData(false);
    } catch (err) {
      setError(err.message || "Could not cancel session.");
    } finally {
      setBusyId("");
    }
  }

  async function completeSession(sessionId) {
    if (!window.confirm("Mark this session as completed?")) return;

    setBusyId(sessionId);
    setError("");
    setMessage("");

    try {
      const result = await apiRequest(
        `/sessions/${sessionId}/complete`,
        { method: "PATCH" }
      );

      setMessage(result.message || "Session completed.");
      await loadData(false);
    } catch (err) {
      setError(err.message || "Could not complete session.");
    } finally {
      setBusyId("");
    }
  }

  function statusLabel(session) {
    if (rejected(session)) return "Rejected";
    return session.status;
  }

  if (loading) {
    return (
      <div className="container">
        <div className="session-loading">Loading your session dashboard...</div>
      </div>
    );
  }

  return (
    <main className="container session-page">
      <div className="session-heading">
        <div>
          <span className="session-eyebrow">LEARNLOOP • CONNECT & GROW</span>
          <h1>Sessions & Scheduling</h1>
          <p>Plan learning sessions, manage invitations and track your progress.</p>
        </div>

        <button
          className="session-refresh"
          type="button"
          onClick={() => loadData()}
        >
          ↻ Refresh
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {message && <div className="alert-success">{message}</div>}

      <section className="session-stats">
        <div className="session-stat">
          <span className="stat-icon">▤</span>
          <div>
            <strong>{sessions.length}</strong>
            <span>Total sessions</span>
          </div>
        </div>

        <div className="session-stat">
          <span className="stat-icon pending-icon">◷</span>
          <div>
            <strong>{pendingCount}</strong>
            <span>Pending requests</span>
          </div>
        </div>

        <div className="session-stat">
          <span className="stat-icon upcoming-icon">▣</span>
          <div>
            <strong>{upcomingCount}</strong>
            <span>Upcoming sessions</span>
          </div>
        </div>

        <div className="session-stat">
          <span className="stat-icon completed-icon">✓</span>
          <div>
            <strong>{completedCount}</strong>
            <span>Completed sessions</span>
          </div>
        </div>
      </section>

      <section
  id="session-booking-form"
  className="session-booking-card"
>
        <div className="session-section-heading">
          <div>
            <span className="session-eyebrow">START LEARNING</span>
            <h2>Book a new session</h2>
            <p>Choose a student, select a skill and request a suitable time.</p>
          </div>
          <button
  type="button"
  className="booking-symbol"
  title="Go to booking form"
  onClick={() =>
    document.getElementById("session-booking-form")
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
  }
>
  ＋
</button>
        </div>

        {matches.length === 0 ? (
          <div className="session-no-matches">
            <div className="no-match-icon">⌕</div>
            <h3>No matched students available</h3>
            <p>
              Your booking form needs a student match. Check that your
              learning skills are set up and that another student teaches
              one of those skills.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => loadData()}
            >
              Check for matches again
            </button>
          </div>
        ) : (
          <form className="session-form" onSubmit={handleBooking}>
            <div className="session-form-grid">
              <div className="form-group">
                <label className="form-label">Select student</label>
                <select
                  className="form-select"
                  value={teacherId}
                  onChange={(e) => {
                    setTeacherId(e.target.value);
                    setSkillName("");
                  }}
                  required
                >
                  <option value="">Choose a student</option>
                  {matches.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Skill to learn</label>
                <select
                  className="form-select"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  required
                  disabled={!teacherId}
                >
                  <option value="">Choose a skill</option>
                 {availableSkills.map((skill) => (
  <option key={skill} value={skill}>
    {skill}
  </option>
))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Session date</label>
                <input
                  className="form-input"
                  type="date"
                  value={date}
                  min={today()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Start time</label>
                <input
                  className="form-input"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Duration</label>
                <select
                  className="form-select"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  <option value="30">30 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="90">1 hour 30 minutes</option>
                  <option value="120">2 hours</option>
                </select>
              </div>
            </div>

            <div className="session-form-footer">
              <p>Requests are subject to both students' availability.</p>
              <button
                className="btn-primary session-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Sending request..." : "Send session request →"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="session-list-section">
        <div className="session-section-heading">
          <div>
            <span className="session-eyebrow">YOUR ACTIVITY</span>
            <h2>My sessions</h2>
            <p>Manage your invitations and follow your learning schedule.</p>
          </div>
        </div>

        
<div className="session-tabs">
  {[
    ["all", "All Sessions", sessions.length],
    ["incoming", "Incoming", incoming.length],
    ["outgoing", "Sent Requests", outgoing.length],
    ["upcoming", "Upcoming", upcoming.length],
    ["completed", "Completed", completed.length],
    ["cancelled", "Cancelled", cancelled.length],
  ].map(([key, label, count]) => (
    <button
      key={key}
      className={tab === key ? "session-tab active" : "session-tab"}
      onClick={() => setTab(key)}
    >
      {label} ({count})
    </button>
  ))}
</div>

          

        <div className="session-filters">
          <input
            className="form-input session-search"
            placeholder="Search by student or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="form-select session-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>Accepted</option>
            <option>Rejected</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>

        {visibleSessions.length === 0 ? (
          <div className="session-empty">
            <div className="session-empty-icon">▤</div>
            <h3>No sessions to display</h3>
            <p>
              Try changing your filters or send a session request to get started.
            </p>
          </div>
        ) : (
          <div className="session-card-list">
            {visibleSessions.map((session) => {
              const isTeacher = session.teacherId === currentStudent.id;
              const otherPerson = isTeacher
                ? session.learnerName
                : session.teacherName;
              const isBusy = busyId === session.id;
              const status = statusLabel(session);

              return (
                <article className="session-item" key={session.id}>
                  <div className="session-item-main">
                    <div className="session-avatar">
                      {(otherPerson || "?").charAt(0).toUpperCase()}
                    </div>

                    <div className="session-item-details">
                      <div className="session-item-title">
                        <h3>{session.skillName}</h3>
                        <span className={`session-status status-${status.toLowerCase()}`}>
                          {status}
                        </span>
                      </div>

                      <p>
                        {isTeacher ? "Learner" : "Teacher"}:{" "}
                        <strong>{otherPerson || "Unknown student"}</strong>
                      </p>

                      <div className="session-meta">
                        <span>▣ {formatDate(session.date)}</span>
                        <span>◷ {formatTime(session.startTime)}</span>
                        <span>◴ {session.duration} min</span>
                      </div>

                      {session.cancellationReason && (
                        <p className="session-reason">
                          Cancellation reason: {session.cancellationReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="session-actions">
                    {session.status === "Pending" &&
                      !rejected(session) &&
                      isTeacher && (
                        <>
                          <button
                            className="session-action accept-action"
                            disabled={isBusy}
                            onClick={() => respondToSession(session.id, "accept")}
                          >
                            Accept
                          </button>
                          <button
                            className="session-action reject-action"
                            disabled={isBusy}
                            onClick={() => respondToSession(session.id, "reject")}
                          >
                            Reject
                          </button>
                        </>
                      )}

                    {["Pending", "Accepted"].includes(session.status) &&
                      !rejected(session) && (
                        <button
                          className="session-action cancel-action"
                          disabled={isBusy}
                          onClick={() => cancelSession(session.id)}
                        >
                          Cancel
                        </button>
                      )}

                    {session.status === "Accepted" && (
                      <button
                        className="session-action complete-action"
                        disabled={isBusy}
                        onClick={() => completeSession(session.id)}
                      >
                        Complete
                      </button>
                    )}

                    {isBusy && <span className="session-saving">Updating...</span>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
