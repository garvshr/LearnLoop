import React, { useEffect, useState } from "react";
import Icon from "../icons.jsx";
import StudentAvatar from "../components/StudentAvatar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Pagination from "../components/Pagination.jsx";
import StudentDetailsDrawer from "./StudentDetailsDrawer.jsx";
import { fetchStudents } from "../api/adminApi.js";
import { useDebouncedValue } from "../hooks/useDebouncedValue.js";
import { formatDate } from "../utils/format.js";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest registration" },
  { value: "oldest", label: "Oldest registration" },
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "name-desc", label: "Name (Z–A)" },
];

const EMPTY_PAGINATION = { page: 1, limit: 10, total: 0, totalPages: 1 };

function SkillChips({ names }) {
  if (!names || names.length === 0) {
    return <span className="admin-muted">None yet</span>;
  }

  const visible = names.slice(0, 2);
  const hidden = names.length - visible.length;

  return (
    <span className="admin-chip-row">
      {visible.map((name) => (
        <span key={name} className="admin-chip">
          {name}
        </span>
      ))}
      {hidden > 0 && <span className="admin-chip is-more">+{hidden}</span>}
    </span>
  );
}

export default function StudentsPage({ onEditAccount }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");

  const search = useDebouncedValue(searchInput, 300);

  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    fetchStudents({ page, limit, search, status, sort })
      .then((data) => {
        if (!active) return;
        setStudents(data.students || []);
        setPagination(data.pagination || EMPTY_PAGINATION);
        setPage(data.pagination?.page || page);
      })
      .catch((err) => {
        if (!active) return;
        setStudents([]);
        setError(err.message || "Could not load students");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, limit, search, status, sort, reloadToken]);

  const filtersActive = Boolean(search) || status !== "all";

  const handleSearchChange = (event) => {
    setSearchInput(event.target.value);
    setPage(1);
  };

  const handleStatusChange = (event) => {
    setStatus(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event) => {
    setSort(event.target.value);
    setPage(1);
  };

  const handleLimitChange = (nextLimit) => {
    setLimit(nextLimit);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setStatus("all");
    setSort("newest");
    setPage(1);
  };

  const colSpan = 7;

  return (
    <div className="admin-page">
      <section className="admin-welcome">
        <div>
          <p className="admin-eyebrow">Registered students</p>
          <h2 className="admin-welcome-title">All student accounts</h2>
          <p className="admin-welcome-text">
            Browse every student registered on LearnLoop, inspect their teaching
            and learning skills, and open a profile for full account details.
          </p>
        </div>

        <span className="admin-welcome-chip">
          <Icon name="students" size={15} />
          {pagination.total} {pagination.total === 1 ? "student" : "students"}
        </span>
      </section>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Icon name="search" size={17} />
            <input
              type="search"
              className="admin-input"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by name or email"
              aria-label="Search students by name or email"
            />
          </label>

          <div className="admin-toolbar-filters">
            <label className="admin-field">
              <span className="admin-field-label">Status</span>
              <select
                className="admin-select"
                value={status}
                onChange={handleStatusChange}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              <span className="admin-field-label">Sort by</span>
              <select
                className="admin-select"
                value={sort}
                onChange={handleSortChange}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="admin-btn admin-btn-refresh"
              onClick={() => setReloadToken((token) => token + 1)}
              disabled={loading}
              title="Reload students"
            >
              <Icon name="refresh" size={16} />
              Refresh
            </button>
          </div>
        </div>

        {error ? (
          <div className="admin-state">
            <span className="admin-state-icon is-error">
              <Icon name="alert" size={22} />
            </span>
            <p className="admin-state-title">Could not load students</p>
            <p className="admin-state-text">{error}</p>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Try again
            </button>
          </div>
        ) : loading && students.length === 0 ? (
          <div className="admin-state">
            <span className="admin-spinner" aria-hidden="true" />
            <p className="admin-state-text">Loading students…</p>
          </div>
        ) : students.length === 0 ? (
          <div className="admin-state">
            <span className="admin-state-icon">
              <Icon name="students" size={22} />
            </span>
            <p className="admin-state-title">
              {filtersActive ? "No students match these filters" : "No students registered yet"}
            </p>
            <p className="admin-state-text">
              {filtersActive
                ? "Try a different search term or reset the filters to see every student."
                : "Once students sign up they will appear in this list."}
            </p>
            {filtersActive && (
              <button
                type="button"
                className="admin-btn"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={`admin-table-wrap ${loading ? "is-busy" : ""}`}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Email address</th>
                    <th scope="col">Skills offered</th>
                    <th scope="col">Skills interested in</th>
                    <th scope="col">Registered</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="admin-table-actions">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="admin-student-cell">
                          <StudentAvatar
                            name={student.name}
                            src={student.avatarUrl}
                          />
                          <div className="admin-student-meta">
                            <button
                              type="button"
                              className="admin-student-link"
                              onClick={() => setSelectedId(student.id)}
                            >
                              {student.name}
                            </button>
                            <span className="admin-student-branch">
                              {student.branch} · {student.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="admin-cell-email">{student.email}</td>

                      <td>
                        <SkillChips
                          names={student.teachingSkills.map((skill) => skill.name)}
                        />
                      </td>

                      <td>
                        <SkillChips names={student.learningSkills} />
                      </td>

                      <td className="admin-cell-date">
                        {formatDate(student.createdAt)}
                      </td>

                      <td>
                        <StatusBadge status={student.accountStatus} />
                      </td>

                      <td className="admin-table-actions">
                        <button
                          type="button"
                          className="admin-row-btn"
                          onClick={() => setSelectedId(student.id)}
                        >
                          <Icon name="eye" size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
              onLimitChange={handleLimitChange}
              disabled={loading}
            />
          </>
        )}
      </section>

      <StudentDetailsDrawer
        studentId={selectedId}
        onClose={() => setSelectedId(null)}
        onEditAccount={(id) => {
          setSelectedId(null);
          onEditAccount(id);
        }}
      />
    </div>
  );
}
