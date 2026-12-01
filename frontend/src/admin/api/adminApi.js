import { apiRequest } from "../../api/client.js";

/**
 * Admin API helpers.
 * Every request is authorised by the shared Bearer token and validated
 * server-side by the admin middleware.
 */

export function fetchStudents({
  page = 1,
  limit = 10,
  search = "",
  status = "all",
  sort = "newest",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    status,
    sort,
  });

  if (search) params.set("search", search);

  return apiRequest(`/admin/students?${params.toString()}`);
}

export function fetchStudentDetails(studentId) {
  return apiRequest(`/admin/students/${encodeURIComponent(studentId)}`);
}

export function updateStudentAccount(studentId, updates) {
  return apiRequest(`/admin/students/${encodeURIComponent(studentId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}
