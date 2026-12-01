import React from "react";
import { getInitials } from "../utils/format.js";

/**
 * Displays the student's uploaded avatar when available,
 * otherwise falls back to initials (the project's existing pattern).
 */
export default function StudentAvatar({ name, src, size = "md" }) {
  if (src) {
    return (
      <img
        className={`admin-student-avatar is-${size}`}
        src={src}
        alt={`${name} profile picture`}
        loading="lazy"
      />
    );
  }

  return (
    <span className={`admin-student-avatar is-${size} is-initials`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
