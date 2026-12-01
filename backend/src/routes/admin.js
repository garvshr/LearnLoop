import { Router } from "express";
import { BRANCHES } from "../data/seed.js";
import {
  ACCOUNT_STATUSES,
  getStudentDetailForAdmin,
  listStudentsForAdmin,
  sanitizeStudent,
  updateStudentAccount,
} from "../data/store.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

const SORT_OPTIONS = ["newest", "oldest", "name-asc", "name-desc"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_PAGE_SIZE = 50;
// Fields admins must never change through these endpoints.
const READ_ONLY_FIELDS = ["password", "role", "teachingSkills", "learningSkills"];

function parsePositiveInt(value, fallback) {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// GET /api/admin/students — paginated, searchable, sortable student roster
router.get("/students", requireAdmin, (req, res) => {
  const page = parsePositiveInt(req.query.page, 1);
  const limit = parsePositiveInt(req.query.limit, 10);

  if (page === null || limit === null) {
    return res
      .status(400)
      .json({ error: "page and limit must be positive integers" });
  }

  if (limit > MAX_PAGE_SIZE) {
    return res
      .status(400)
      .json({ error: `limit cannot be greater than ${MAX_PAGE_SIZE}` });
  }

  const status = String(req.query.status || "all").toLowerCase();
  if (status !== "all" && !ACCOUNT_STATUSES.includes(status)) {
    return res.status(400).json({
      error: `status must be one of: all, ${ACCOUNT_STATUSES.join(", ")}`,
    });
  }

  const sort = String(req.query.sort || "newest").toLowerCase();
  if (!SORT_OPTIONS.includes(sort)) {
    return res
      .status(400)
      .json({ error: `sort must be one of: ${SORT_OPTIONS.join(", ")}` });
  }

  const search = String(req.query.search || "").trim().slice(0, 120);

  const result = listStudentsForAdmin({ page, limit, search, status, sort });

  return res.json({
    ...result,
    filters: { statuses: ACCOUNT_STATUSES, sorts: SORT_OPTIONS },
  });
});

// GET /api/admin/students/:id — single student profile for the details view
router.get("/students/:id", requireAdmin, (req, res) => {
  const detail = getStudentDetailForAdmin(req.params.id);

  if (!detail) {
    return res.status(404).json({ error: "Student not found" });
  }

  return res.json(detail);
});

// PATCH /api/admin/students/:id — update editable account information
router.patch("/students/:id", requireAdmin, (req, res) => {
  const body = req.body || {};

  const blockedField = READ_ONLY_FIELDS.find((field) => body[field] !== undefined);
  if (blockedField) {
    return res.status(400).json({
      error: `"${blockedField}" cannot be changed from the admin dashboard`,
    });
  }

  const updates = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2 || name.length > 80) {
      return res
        .status(400)
        .json({ error: "Name must be between 2 and 80 characters" });
    }
    updates.name = name;
  }

  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (email.length > 120 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }
    updates.email = email;
  }

  if (body.branch !== undefined) {
    const branch = String(body.branch).trim();
    if (!BRANCHES.includes(branch)) {
      return res.status(400).json({ error: "Invalid branch selected" });
    }
    updates.branch = branch;
  }

  if (Object.keys(updates).length === 0) {
    return res
      .status(400)
      .json({ error: "Nothing to update. Provide a name, email, or branch." });
  }

  const result = updateStudentAccount(req.params.id, updates);

  if (result.error === "not_found") {
    return res.status(404).json({ error: "Student not found" });
  }

  if (result.error === "email_taken") {
    return res
      .status(409)
      .json({ error: "That email address is already used by another account" });
  }

  return res.json({ student: sanitizeStudent(result.student) });
});

export default router;
