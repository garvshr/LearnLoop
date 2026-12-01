import React, { useEffect } from "react";
import Icon from "../icons.jsx";

/** Inline toast used for success/error notifications. */
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      className={`admin-toast is-${toast.tone || "success"}`}
      role={toast.tone === "error" ? "alert" : "status"}
    >
      <Icon name={toast.tone === "error" ? "alert" : "check"} size={17} />
      <span className="admin-toast-text">{toast.message}</span>
      <button
        type="button"
        className="admin-toast-close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <Icon name="close" size={15} />
      </button>
    </div>
  );
}
