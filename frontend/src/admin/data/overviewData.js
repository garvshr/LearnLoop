import {
  BRANCHES,
  SEED_STUDENTS,
  SKILL_CATALOG,
} from "../../../../backend/src/data/seed.js";

/**
 * Overview metrics derived from the backend seed data.
 * Nothing on this page is fetched from the API yet; these helpers only
 * read the shared seed module so the dashboard reflects real project data
 * instead of hard-coded values.
 */

const students = SEED_STUDENTS;

const studentsWithTeachingSkills = students.filter(
  (student) => student.teachingSkills?.length > 0
);

const completeProfiles = students.filter(
  (student) => student.teachingSkills?.length > 0 && student.learningSkills?.length > 0
);

const totalTeachingSkills = students.reduce(
  (total, student) => total + (student.teachingSkills?.length || 0),
  0
);

const totalLearningSkills = students.reduce(
  (total, student) => total + (student.learningSkills?.length || 0),
  0
);

function getInitials(name) {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export const OVERVIEW_STATS = [
  {
    id: "students",
    label: "Total Students",
    value: students.length,
    note: `across ${BRANCHES.length} branches`,
    icon: "students",
    tone: "indigo",
  },
  {
    id: "active",
    label: "Active Users",
    value: completeProfiles.length,
    note: "with complete teaching and learning profiles",
    icon: "activity",
    tone: "sky",
  },
  {
    id: "exchanges",
    label: "Completed Exchanges",
    value: 0,
    note: "no exchange records in seed data",
    icon: "categories",
    tone: "green",
  },
  {
    id: "reported",
    label: "Reported Users",
    value: 0,
    note: "no reports in seed data",
    icon: "reports",
    tone: "amber",
  },
];

const ACTIVITY_TONES = ["indigo", "green", "amber", "sky", "slate"];

export const RECENT_ACTIVITY = studentsWithTeachingSkills
  .slice(-5)
  .reverse()
  .map((student, index) => {
    const skills = student.teachingSkills.map((skill) => skill.name);

    return {
      id: student.id,
      initials: getInitials(student.name),
      tone: ACTIVITY_TONES[index % ACTIVITY_TONES.length],
      text: `${student.name} teaches ${skills.join(", ")}`,
      meta: `${student.branch} · ${skills.length} teaching · ${student.learningSkills.length} learning`,
    };
  });

export const PLATFORM_SNAPSHOT = [
  { label: "Teaching skills offered", value: totalTeachingSkills },
  { label: "Learning goals set", value: totalLearningSkills },
  { label: "Skills in catalog", value: SKILL_CATALOG.length },
];
