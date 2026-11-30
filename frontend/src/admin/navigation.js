/**
 * Admin navigation metadata.
 * Single source of truth for sidebar links and page titles.
 */
export const ADMIN_PROFILE = {
  name: "Platform Admin",
  role: "Administrator",
  initials: "PA",
};

export const NAV_SECTIONS = [
  {
    id: "overview",
    label: "Overview",
    title: "Overview",
    description: "Platform health and activity at a glance.",
    icon: "overview",
  },
  {
    id: "students",
    label: "Students",
    title: "Students",
    description: "Browse, review, and manage student accounts.",
    icon: "students",
  },
  {
    id: "user-management",
    label: "User Management",
    title: "User Management",
    description: "Handle roles, permissions, and account suspension.",
    icon: "userManagement",
  },
  {
    id: "skill-categories",
    label: "Skill Categories",
    title: "Skill Categories",
    description: "Organize the catalog of skills offered on LearnLoop.",
    icon: "categories",
  },
  {
    id: "reported-users",
    label: "Reported Users",
    title: "Reported Users",
    description: "Review reports submitted by the community.",
    icon: "reports",
  },
  {
    id: "analytics",
    label: "Analytics",
    title: "Analytics",
    description: "Track growth, engagement, and exchange trends.",
    icon: "analytics",
  },
  {
    id: "activity-tracking",
    label: "Activity Tracking",
    title: "Activity Tracking",
    description: "Follow what students and admins are doing.",
    icon: "activity",
  },
];

export const DEFAULT_SECTION_ID = "overview";

export function getSection(sectionId) {
  return (
    NAV_SECTIONS.find((section) => section.id === sectionId) ??
    NAV_SECTIONS[0]
  );
}

export function readSectionFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return NAV_SECTIONS.some((section) => section.id === hash)
    ? hash
    : DEFAULT_SECTION_ID;
}
