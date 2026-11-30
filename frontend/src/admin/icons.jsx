import React from "react";

/**
 * Lightweight inline icon set for the admin dashboard.
 * Keeps the project dependency-free (no icon package).
 */
const ICONS = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  students: (
    <>
      <path d="M16 21v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V21" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M17 3.7a3.5 3.5 0 0 1 0 6.6" />
      <path d="M22 21v-1.5a4 4 0 0 0-3-3.87" />
    </>
  ),
  userManagement: (
    <>
      <path d="M12 2.5 4.5 5.5v5.6c0 4.4 3.1 8.4 7.5 9.4 4.4-1 7.5-5 7.5-9.4V5.5L12 2.5Z" />
      <path d="M9.2 11.8 11.3 14l3.6-4" />
    </>
  ),
  categories: (
    <>
      <path d="m12 2.8 8.6 4.6-8.6 4.6L3.4 7.4 12 2.8Z" />
      <path d="m3.4 12.2 8.6 4.6 8.6-4.6" />
      <path d="m3.4 16.9 8.6 4.6 8.6-4.6" />
    </>
  ),
  reports: (
    <>
      <path d="M5 21V4" />
      <path d="M5 5.2c3.2-2 6.2 1.6 9.4-.2V15c-3.2 1.8-6.2-1.8-9.4.2" />
    </>
  ),
  analytics: (
    <>
      <path d="M3 3v16.5A1.5 1.5 0 0 0 4.5 21H21" />
      <path d="M7.5 16.5v-4" />
      <path d="M12 16.5V8" />
      <path d="M16.5 16.5v-6" />
    </>
  ),
  activity: <path d="M2.5 12h4l2.4-6.4 4.3 12.8L15.7 12h5.8" />,
  logout: (
    <>
      <path d="M9 21H5.5A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3H9" />
      <path d="m15.5 16.5 4.5-4.5-4.5-4.5" />
      <path d="M20 12H9" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8.5a6 6 0 1 0-12 0c0 5-2 6.5-2 6.5h16s-2-1.5-2-6.5Z" />
      <path d="M10.3 19a2 2 0 0 0 3.4 0" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  brand: (
    <>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="M6.5 10v4.6c0 1.9 2.5 3.4 5.5 3.4s5.5-1.5 5.5-3.4V10" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  arrowUp: <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  arrowDown: <path d="M12 5v14m0 0 6-6m-6 6-6-6" />,
};

export default function Icon({ name, size = 18, strokeWidth = 1.8, className }) {
  const glyph = ICONS[name];

  if (!glyph) return null;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {glyph}
    </svg>
  );
}
