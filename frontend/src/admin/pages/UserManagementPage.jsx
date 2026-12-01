import React, { useEffect, useState } from "react";
import Icon from "../icons.jsx";
import StudentAvatar from "../components/StudentAvatar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Pagination from "../components/Pagination.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Toast from "../components/Toast.jsx";
import { fetchStudentDetails, fetchStudents, updateStudentAccount } from "../api/adminApi.js";
import { apiRequest } from "../../api/client.js";
import { useDebouncedValue } from "../hooks/useDebouncedValue.js";
import { formatDate } from "../utils/format.js";

const LIST_LIMIT = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EMPTY_PAGINATION = { page: 1, limit: LIST_LIMIT, total: 0, totalPages: 1 };

function buildChanges(student, form) {
  const changes = [];
  if (form.name !== student.name) changes.push("name");
  if (form.email !== student.email) changes.push("email address");
  if (form.branch !== student.branch) changes.push("branch");
  return changes;
}

export default function UserManagementPage({ initialStudentId = null }) {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, 300);

  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [selectedId, setSelectedId] = useState(initialStudentId);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [form, setForm] = useState({ name: "", email: "", branch: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [branches, setBranches] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Account list
  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError("");

    fetchStudents({ page, limit: LIST_LIMIT, search, status: "all", sort: "name-asc" })
      .then((data) => {
        if (!active) return;
        setList(data.students || []);
        setPagination(data.pagination || EMPTY_PAGINATION);
        setPage(data.pagination?.page || page);
      })
      .catch((err) => {
        if (!active) return;
        setList([]);
        setListError(err.message || "Could not load accounts");
      })
      .finally(() => {
        if (active) setListLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, reloadToken]);

  // Branch options come from the shared metadata endpoint
  useEffect(() => {
    let active = true;

    apiRequest("/meta")
      .then((data) => {
        if (active) setBranches(data.branches || []);
      })
      .catch(() => {
        if (active) setBranches([]);
      });

    return () => {
      active = false;
    };
  }, []);

  // Selected account details
  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return undefined;
    }

    let active = true;
    setDetailLoading(true);
    setDetailError("");
    setFieldErrors({});

    fetchStudentDetails(selectedId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setForm({
          name: data.student.name,
          email: data.student.email,
          branch: data.student.branch,
        });
      })
      .catch((err) => {
        if (!active) return;
        setDetail(null);
        setDetailError(err.message || "Could not load this account");
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId]);

  const student = detail?.student;
  const changes = student ? buildChanges(student, form) : [];
  const isDirty = changes.length > 0;

  const validate = () => {
    const errors = {};

    const name = form.name.trim();
    if (name.length < 2 || name.length > 80) {
      errors.name = "Name must be between 2 and 80 characters";
    }

    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) {
      errors.email = "Enter a valid email address";
    }

    if (!form.branch) {
      errors.branch = "Select a branch";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFieldChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isDirty) return;
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!student) return;

    setSaving(true);

    try {
      const payload = {};
      if (form.name.trim() !== student.name) payload.name = form.name.trim();
      if (form.email.trim() !== student.email) payload.email = form.email.trim();
      if (form.branch !== student.branch) payload.branch = form.branch;

      const data = await updateStudentAccount(student.id, payload);
      const updated = data.student;

      setDetail({ ...detail, student: updated });
      setForm({ name: updated.name, email: updated.email, branch: updated.branch });
      setList((current) =>
        current.map((row) =>
          row.id === updated.id
            ? { ...row, name: updated.name, email: updated.email, branch: updated.branch }
            : row
        )
      );
      setConfirmOpen(false);
      setToast({ tone: "success", message: `Account updated for ${updated.name}.` });
    } catch (err) {
      setConfirmOpen(false);
      setToast({
        tone: "error",
        message: err.message || "Could not update this account",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!student) return;
    setForm({
      name: student.name,
      email: student.email,
      branch: student.branch,
    });
    setFieldErrors({});
  };

  return (
    <div className="admin-page">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <section className="admin-welcome">
        <div>
          <p className="admin-eyebrow">User account management</p>
          <h2 className="admin-welcome-title">Manage student accounts</h2>
          <p className="admin-welcome-text">
            Review account information and correct a student's name, email
            address, or branch. Sign-in credentials stay under the student's
            control.
          </p>
        </div>

        <span className="admin-welcome-chip">
          <Icon name="userManagement" size={15} />
          {pagination.total} accounts
        </span>
      </section>

      <div className="admin-users-layout">
        <section className="admin-panel admin-users-list-panel">
          <div className="admin-panel-header">
            <div>
              <h3 className="admin-panel-title">Accounts</h3>
              <p className="admin-panel-subtitle">Select an account to manage it.</p>
            </div>
          </div>

          <div className="admin-list-search">
            <label className="admin-search">
              <Icon name="search" size={16} />
              <input
                type="search"
                className="admin-input"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setPage(1);
                }}
                placeholder="Search name or email"
                aria-label="Search accounts by name or email"
              />
            </label>
          </div>

          {listError ? (
            <div className="admin-state admin-state-inline">
              <span className="admin-state-icon is-error">
                <Icon name="alert" size={20} />
              </span>
              <p className="admin-state-text">{listError}</p>
              <button
                type="button"
                className="admin-btn"
                onClick={() => setReloadToken((token) => token + 1)}
              >
                Try again
              </button>
            </div>
          ) : listLoading && list.length === 0 ? (
            <div className="admin-state admin-state-inline">
              <span className="admin-spinner" aria-hidden="true" />
              <p className="admin-state-text">Loading accounts…</p>
            </div>
          ) : list.length === 0 ? (
            <div className="admin-state admin-state-inline">
              <span className="admin-state-icon">
                <Icon name="user" size={20} />
              </span>
              <p className="admin-state-text">No accounts match this search.</p>
            </div>
          ) : (
            <ul className={`admin-user-list ${listLoading ? "is-busy" : ""}`}>
              {list.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className={`admin-user-row ${
                      row.id === selectedId ? "is-selected" : ""
                    }`}
                    onClick={() => setSelectedId(row.id)}
                    aria-current={row.id === selectedId ? "true" : undefined}
                  >
                    <StudentAvatar name={row.name} src={row.avatarUrl} size="sm" />
                    <span className="admin-user-row-text">
                      <span className="admin-user-row-name">{row.name}</span>
                      <span className="admin-user-row-email">{row.email}</span>
                    </span>
                    <StatusBadge status={row.accountStatus} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={setPage}
            onLimitChange={() => {}}
            disabled={listLoading}
          />
        </section>

        <section className="admin-panel admin-user-detail-panel">
          {!selectedId ? (
            <div className="admin-state">
              <span className="admin-state-icon">
                <Icon name="user" size={22} />
              </span>
              <p className="admin-state-title">No account selected</p>
              <p className="admin-state-text">
                Choose an account from the list to see its details and edit the
                information admins are allowed to change.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="admin-state">
              <span className="admin-spinner" aria-hidden="true" />
              <p className="admin-state-text">Loading account…</p>
            </div>
          ) : detailError ? (
            <div className="admin-state">
              <span className="admin-state-icon is-error">
                <Icon name="alert" size={22} />
              </span>
              <p className="admin-state-title">Could not load this account</p>
              <p className="admin-state-text">{detailError}</p>
            </div>
          ) : student ? (
            <>
              <div className="admin-account-head">
                <StudentAvatar name={student.name} src={student.avatarUrl} size="lg" />
                <div className="admin-account-head-text">
                  <h3 className="admin-drawer-name">{student.name}</h3>
                  <p className="admin-drawer-email">{student.email}</p>
                </div>
                <StatusBadge status={student.accountStatus} />
              </div>

              <dl className="admin-readonly-grid">
                <div>
                  <dt>Account ID</dt>
                  <dd>{student.id}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>Student</dd>
                </div>
                <div>
                  <dt>Registered</dt>
                  <dd>{formatDate(student.createdAt)}</dd>
                </div>
                <div>
                  <dt>Branch</dt>
                  <dd>{student.branch}</dd>
                </div>
                <div>
                  <dt>Skills offered</dt>
                  <dd>{detail.stats?.teachingSkillCount ?? 0}</dd>
                </div>
                <div>
                  <dt>Skills interested in</dt>
                  <dd>{detail.stats?.learningSkillCount ?? 0}</dd>
                </div>
              </dl>

              <form className="admin-account-form" onSubmit={handleSubmit} noValidate>
                <h4 className="admin-drawer-section-title">Editable information</h4>

                <label className="admin-field">
                  <span className="admin-field-label">Full name</span>
                  <input
                    type="text"
                    className={`admin-input ${fieldErrors.name ? "is-invalid" : ""}`}
                    value={form.name}
                    onChange={handleFieldChange("name")}
                    maxLength={80}
                  />
                  {fieldErrors.name && (
                    <span className="admin-field-error">{fieldErrors.name}</span>
                  )}
                </label>

                <label className="admin-field">
                  <span className="admin-field-label">Email address</span>
                  <input
                    type="email"
                    className={`admin-input ${fieldErrors.email ? "is-invalid" : ""}`}
                    value={form.email}
                    onChange={handleFieldChange("email")}
                    maxLength={120}
                  />
                  {fieldErrors.email ? (
                    <span className="admin-field-error">{fieldErrors.email}</span>
                  ) : (
                    <span className="admin-field-hint">
                      Used by the student to sign in.
                    </span>
                  )}
                </label>

                <label className="admin-field">
                  <span className="admin-field-label">Branch</span>
                  <select
                    className={`admin-select ${fieldErrors.branch ? "is-invalid" : ""}`}
                    value={form.branch}
                    onChange={handleFieldChange("branch")}
                  >
                    <option value="">Select a branch</option>
                    {branches.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.branch && (
                    <span className="admin-field-error">{fieldErrors.branch}</span>
                  )}
                </label>

                <div className="admin-locked-row">
                  <span className="admin-locked-icon">
                    <Icon name="lock" size={16} />
                  </span>
                  <div>
                    <p className="admin-locked-title">Password &amp; role</p>
                    <p className="admin-locked-text">
                      Authentication details are managed by the student and
                      cannot be viewed or changed from this dashboard.
                    </p>
                  </div>
                </div>

                <p className="admin-account-note">
                  Account status is shown for reference. Suspending or blocking
                  accounts is handled in a later moderation stage.
                </p>

                <div className="admin-form-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={handleReset}
                    disabled={!isDirty || saving}
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="admin-btn admin-btn-primary"
                    disabled={!isDirty || saving}
                  >
                    <Icon name="check" size={16} />
                    Save changes
                  </button>
                </div>
              </form>
            </>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Save account changes?"
        message={
          student
            ? `Update the ${changes.join(", ")} for ${student.name}? Changes take effect immediately.`
            : ""
        }
        confirmLabel="Save changes"
        busyLabel="Saving…"
        busy={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
