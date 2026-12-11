import React from "react";
import AppIcon from "./AppIcon.jsx";

export function EmptyState({ icon, title = "No records found", message, action }) {
  const renderedIcon = icon || <AppIcon name="clipboard" size={30} />;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 1.5rem",
        textAlign: "center",
        backgroundColor: "var(--color-bg)",
        borderRadius: "8px",
        border: "1px dashed var(--border-color)",
      }}
    >
      <div style={{ display: "inline-flex", marginBottom: "0.75rem" }}>{renderedIcon}</div>
      <h4 style={{ fontSize: "1rem", fontWeight: 600, color: "var(--color-text-main)", marginBottom: "0.25rem" }}>
        {title}
      </h4>
      {message && (
        <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", maxWidth: "380px", marginBottom: action ? "1rem" : 0 }}>
          {message}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}

export default EmptyState;
