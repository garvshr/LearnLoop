import React from "react";
import { statusLabel } from "../utils/format.js";

export default function StatusBadge({ status }) {
  return (
    <span className={`admin-badge is-${status || "unknown"}`}>
      <span className="admin-badge-dot" aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}
