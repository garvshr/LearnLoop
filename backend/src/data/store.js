import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_ADMIN, SEED_STUDENTS, SKILL_CATALOG } from "./seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "db.json");

/** Account states an admin can see and filter on. */
export const ACCOUNT_STATUSES = ["active", "inactive"];

const SEED_START = Date.UTC(2025, 8, 1, 9, 0, 0); // 1 Sep 2025
const SEED_STEP = 5 * 24 * 60 * 60 * 1000; // 5 days between seeded sign-ups

/**
 * Deterministic placeholder registration dates for the seeded students.
 * Records that already carry a `createdAt` keep their stored value.
 */
function seedCreatedAt(index) {
  return new Date(SEED_START + index * SEED_STEP).toISOString();
}

function findCategoryForSkill(skillName) {
  const match = SKILL_CATALOG.find(
    (item) => item.name.toLowerCase() === String(skillName || "").toLowerCase()
  );
  return match ? match.category : "Academics & Other";
}

function normalizeSkill(sk) {
  const proofs = Array.isArray(sk.proofs)
    ? sk.proofs.filter(Boolean)
    : sk.proof
    ? [sk.proof]
    : [];

  return {
    ...sk,
    proofs,
    proof: proofs[0] || null,
  };
}

/**
 * Ensures older student records (from the initial single-skill MVP)
 * seamlessly work with the new teachingSkills[] / learningSkills[] structure.
 */
function normalizeStudent(student, index = 0) {
  let teachingSkills = Array.isArray(student.teachingSkills)
    ? student.teachingSkills.map(normalizeSkill)
    : [];

  if (teachingSkills.length === 0 && student.teachingSkill) {
    teachingSkills = [
      normalizeSkill({
        id: `sk-${student.id}-1`,
        name: student.teachingSkill,
        category: findCategoryForSkill(student.teachingSkill),
        proficiency: "Intermediate",
        description: "",
        teachingExperience: "",
        resourceLinks: [],
        proofs: [],
      }),
    ];
  }

  let learningSkills = Array.isArray(student.learningSkills)
    ? student.learningSkills
    : [];

  if (learningSkills.length === 0 && student.learningSkill) {
    learningSkills = [student.learningSkill];
  }

  return {
    ...student,
    teachingSkills,
    learningSkills,
    availability: Array.isArray(student.availability) ? student.availability : [],
    // Account metadata used by the admin dashboard
    role: student.role === "admin" ? "admin" : "student",
    accountStatus: ACCOUNT_STATUSES.includes(student.accountStatus)
      ? student.accountStatus
      : "active",
    avatarUrl: typeof student.avatarUrl === "string" ? student.avatarUrl : "",
    createdAt: student.createdAt || seedCreatedAt(index),
    // Keep convenience fields synced with first entry for backward compatibility
    teachingSkill: teachingSkills[0]?.name || "",
    learningSkill: learningSkills[0] || "",
  };
}

/**
 * Simple JSON-file backed store for the starter MVP.
 * Teammates can replace this with MongoDB / PostgreSQL later without changing route contracts.
 */
function loadStudents() {
  if (!fs.existsSync(DB_PATH)) {
    const seeded = [...SEED_STUDENTS, SEED_ADMIN].map(normalizeStudent);
    fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2));
    return seeded;
  }

  const raw = fs.readFileSync(DB_PATH, "utf-8");
  const students = JSON.parse(raw).map(normalizeStudent);

  // One-time migration: make sure the built-in admin account exists so the
  // dashboard can be signed into even on an already-initialised database.
  if (!students.some((s) => s.role === "admin")) {
    students.push(normalizeStudent(SEED_ADMIN, students.length));
    saveStudents(students);
  }

  return students;
}

function saveStudents(students) {
  fs.writeFileSync(
    DB_PATH,
    JSON.stringify(students.map(normalizeStudent), null, 2)
  );
}

export function getAllStudents() {
  return loadStudents();
}

export function findStudentByEmail(email) {
  const normalized = email.trim().toLowerCase();
  return loadStudents().find((s) => s.email.toLowerCase() === normalized) || null;
}

export function findStudentById(id) {
  return loadStudents().find((s) => s.id === id) || null;
}

export function updateStudentProfile(id, updates) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) return null;

  const existing = students[index];
  let teachingSkills = existing.teachingSkills;
  let learningSkills = existing.learningSkills;

  // Support multi-skill array from Profile Setup while preserving existing skill details
  if (Array.isArray(updates.teachingSkills)) {
    const existingByName = new Map(
      existing.teachingSkills.map((sk) => [sk.name.toLowerCase(), sk])
    );
    teachingSkills = updates.teachingSkills.map((skillName, idx) => {
      const found = existingByName.get(skillName.toLowerCase());
      if (found) return found;
      return {
        id: `sk-${Date.now()}-${idx}`,
        name: skillName,
        category: findCategoryForSkill(skillName),
        proficiency: "Intermediate",
        description: "",
        teachingExperience: "",
        resourceLinks: [],
        proof: null,
      };
    });
  } else if (updates.teachingSkill) {
    const alreadyHas = teachingSkills.some(
      (sk) => sk.name.toLowerCase() === updates.teachingSkill.toLowerCase()
    );
    if (!alreadyHas) {
      teachingSkills = [
        {
          id: `sk-${Date.now()}`,
          name: updates.teachingSkill,
          category: findCategoryForSkill(updates.teachingSkill),
          proficiency: "Intermediate",
          description: "",
          teachingExperience: "",
          resourceLinks: [],
          proof: null,
        },
        ...teachingSkills,
      ];
    }
  }

  if (Array.isArray(updates.learningSkills)) {
    learningSkills = [...new Set(updates.learningSkills.map((s) => s.trim()).filter(Boolean))];
  } else if (updates.learningSkill) {
    const alreadyWants = learningSkills.some(
      (sk) => sk.toLowerCase() === updates.learningSkill.toLowerCase()
    );
    if (!alreadyWants) {
      learningSkills = [updates.learningSkill, ...learningSkills];
    }
  }

  students[index] = normalizeStudent({
    ...existing,
    name: updates.name ?? existing.name,
    branch: updates.branch ?? existing.branch,
    teachingSkills,
    learningSkills,
    availability: Array.isArray(updates.availability)
      ? updates.availability
      : existing.availability,
  });

  saveStudents(students);
  return students[index];
}

export function updateStudentAvailability(id, availability) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) return null;

  students[index] = normalizeStudent({
    ...students[index],
    availability: Array.isArray(availability) ? availability : [],
  });

  saveStudents(students);
  return students[index];
}

export function addTeachingSkill(studentId, skillData) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === studentId);
  if (index === -1) return null;

  const proofs = Array.isArray(skillData.proofs)
    ? skillData.proofs.filter(Boolean)
    : skillData.proof
    ? [skillData.proof]
    : [];

  const newSkill = normalizeSkill({
    id: `sk-${Date.now()}`,
    name: skillData.name,
    category: skillData.category || findCategoryForSkill(skillData.name),
    proficiency: skillData.proficiency || "Intermediate",
    description: skillData.description || "",
    teachingExperience: skillData.teachingExperience || "",
    resourceLinks: Array.isArray(skillData.resourceLinks)
      ? skillData.resourceLinks
      : [],
    proofs,
  });

  students[index] = normalizeStudent({
    ...students[index],
    teachingSkills: [...students[index].teachingSkills, newSkill],
  });

  saveStudents(students);
  return { student: students[index], skill: newSkill };
}

export function updateTeachingSkill(studentId, skillId, updates) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === studentId);
  if (index === -1) return null;

  const currentSkills = students[index].teachingSkills;
  const skillIndex = currentSkills.findIndex((sk) => sk.id === skillId);
  if (skillIndex === -1) return null;

  const updatedSkill = {
    ...currentSkills[skillIndex],
    ...updates,
    id: skillId,
  };

  const nextSkills = [...currentSkills];
  nextSkills[skillIndex] = updatedSkill;

  students[index] = normalizeStudent({
    ...students[index],
    teachingSkills: nextSkills,
  });

  saveStudents(students);
  return { student: students[index], skill: updatedSkill };
}

export function removeTeachingSkill(studentId, skillId) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === studentId);
  if (index === -1) return null;

  students[index] = normalizeStudent({
    ...students[index],
    teachingSkills: students[index].teachingSkills.filter(
      (sk) => sk.id !== skillId
    ),
  });

  saveStudents(students);
  return students[index];
}

export function setLearningSkills(studentId, learningSkills) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === studentId);
  if (index === -1) return null;

  const uniqueSkills = [...new Set(learningSkills.map((s) => s.trim()).filter(Boolean))];

  students[index] = normalizeStudent({
    ...students[index],
    learningSkills: uniqueSkills,
  });

  saveStudents(students);
  return students[index];
}

export function sanitizeStudent(student) {
  const { password: _, ...safe } = normalizeStudent(student);
  return safe;
}

/* ------------------------------------------------------------------
   Admin dashboard queries
   ------------------------------------------------------------------ */

const STUDENT_SORTERS = {
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
};

/** Lightweight row shape for the student table (no proofs, no passwords). */
function toStudentSummary(student) {
  return {
    id: student.id,
    name: student.name,
    email: student.email,
    branch: student.branch,
    avatarUrl: student.avatarUrl,
    accountStatus: student.accountStatus,
    role: student.role,
    createdAt: student.createdAt,
    teachingSkills: student.teachingSkills.map((sk) => ({
      id: sk.id,
      name: sk.name,
      category: sk.category,
      proficiency: sk.proficiency,
    })),
    learningSkills: [...student.learningSkills],
  };
}

/**
 * Paginated, searchable, sortable list of student accounts.
 * Admins themselves are excluded from the student roster.
 */
export function listStudentsForAdmin({
  page = 1,
  limit = 10,
  search = "",
  status = "all",
  sort = "newest",
} = {}) {
  const term = String(search || "").trim().toLowerCase();

  let rows = loadStudents().filter((s) => s.role !== "admin");

  if (term) {
    rows = rows.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term)
    );
  }

  if (status && status !== "all") {
    rows = rows.filter((s) => s.accountStatus === status);
  }

  rows = [...rows].sort(
    STUDENT_SORTERS[sort] || STUDENT_SORTERS.newest
  );

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;

  return {
    students: rows.slice(start, start + limit).map(toStudentSummary),
    pagination: { page: safePage, limit, total, totalPages },
  };
}

function buildProfileStats(student) {
  const teachingSkillCount = student.teachingSkills.length;
  const learningSkillCount = student.learningSkills.length;

  return {
    teachingSkillCount,
    learningSkillCount,
    availabilitySlots: student.availability.length,
    // No exchange records exist in the current data model yet.
    completedExchanges: 0,
    profileComplete: teachingSkillCount > 0 && learningSkillCount > 0,
  };
}

/** Full (sanitized) profile of a single student account. */
export function getStudentDetailForAdmin(id) {
  const student = findStudentById(id);
  if (!student || student.role === "admin") return null;

  return {
    student: sanitizeStudent(student),
    stats: buildProfileStats(student),
  };
}

/**
 * Updates editable account fields. Returns { student } or { error }.
 * Passwords, roles and skill arrays are intentionally not accepted here.
 */
export function updateStudentAccount(id, updates = {}) {
  const students = loadStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1 || students[index].role === "admin") {
    return { error: "not_found" };
  }

  if (updates.email) {
    const normalized = String(updates.email).toLowerCase();
    const duplicate = students.find(
      (s) => s.id !== id && s.email.toLowerCase() === normalized
    );
    if (duplicate) return { error: "email_taken" };
  }

  const existing = students[index];

  students[index] = normalizeStudent({
    ...existing,
    name: updates.name ?? existing.name,
    email: updates.email ?? existing.email,
    branch: updates.branch ?? existing.branch,
  });

  saveStudents(students);
  return { student: students[index] };
}
