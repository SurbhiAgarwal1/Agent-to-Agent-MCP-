import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { AppIcon, iconTheme } from "../common/AppIcon.jsx";

const GRAFANA = import.meta.env.VITE_GRAFANA_URL || "http://localhost:3001";
const JAEGER = import.meta.env.VITE_JAEGER_URL || "http://localhost:16686";
const PROMETHEUS = import.meta.env.VITE_PROMETHEUS_URL || "http://localhost:9090";

const ROLE_LABEL = {
  HOSPITAL_STAFF: "Hospital Staff", BLOOD_BANK_STAFF: "Blood Bank Staff", USER: "Donor Portal", ADMIN: "Admin Console",
};

const MENU = {
  HOSPITAL_STAFF: [
    ["/dashboard", "dashboard", "Dashboard", true], ["/blood-requests/new", "droplet", "Blood Request"], ["/blood-requests", "clipboard", "Request Details", true],
    ["/notifications", "bell", "Notifications", false, "alerts"], ["/profile", "user", "Profile"],
  ],
  BLOOD_BANK_STAFF: [
    ["/bank", "dashboard", "Dashboard", true], ["/bank/inventory", "inventory", "Inventory"], ["/bank/requests", "clipboard", "Blood Requests", false, "requests"],
    ["/bank/donations", "donations", "Donations"], ["/profile", "user", "Profile"],
  ],
  USER: [
    ["/donor", "dashboard", "Dashboard", true], ["/donor/notifications", "bell", "Notifications", false, "requests"],
    ["/donor/history", "history", "Donation History"], ["/profile", "user", "Profile"],
  ],
  ADMIN: [
    ["/admin", "dashboard", "Dashboard", true], ["/blood-requests", "clipboard", "Blood Requests", true], ["/admin/memberships", "hospital", "Hospitals & Banks"],
    ["/admin/users", "users", "Users & Roles"], ["/admin/audit-logs", "logs", "System Logs"], ["/admin/agents", "agents", "Agent Console"],
    ["/blood-requests/new", "droplet", "Raise Request"],
  ],
};

function SideBadge({ icon, isActive = false }) {
  const { bg } = iconTheme(icon);
  return (
    <span className="ico" aria-hidden="true" style={isActive ? undefined : { background: bg }}>
      <AppIcon name={icon} size={15} tone={isActive ? "current" : undefined} />
    </span>
  );
}

export function Sidebar({ isOpen, onClose, badges = {} }) {
  const { user } = useAuth();
  const role = user?.role || "USER";
  const items = MENU[role] || MENU.USER;
  const link = ([to, icon, label, end, badge]) => (
    <NavLink key={to + label} to={to} end={Boolean(end)} onClick={onClose} className={({ isActive }) => `bc-nav${isActive ? " active" : ""}`}>
      {({ isActive }) => (
        <>
          <SideBadge icon={icon} isActive={isActive} />
          <span>{label}</span>
          {badge && badges[badge] > 0 && <span className="bc-badge">{badges[badge]}</span>}
        </>
      )}
    </NavLink>
  );
  const ext = (href, icon, label) => (
    <a key={label} href={href} target="_blank" rel="noreferrer" className="bc-nav">
      <SideBadge icon={icon} />
      <span>{label} ↗</span>
    </a>
  );
  return (
    <aside id="app-sidebar" className={`bc-side sidebar ${isOpen ? "open" : "collapsed"}`} aria-label="Primary navigation">
      <span className="bc-brand">
        <span className="bc-brand-badge" aria-hidden="true"><AppIcon name="droplet" size={18} /></span>
        <span>Blood<b>Connect</b></span>
      </span>
      <div className="bc-role">{ROLE_LABEL[role] || "Member"}</div>
      {items.map(link)}
      {role === "ADMIN" && (
        <>
          <div className="bc-group">Operations Telemetry</div>
          {ext(GRAFANA, "grafana", "Grafana Dashboards")}
          {ext(JAEGER, "jaeger", "Jaeger Traces")}
          {ext(PROMETHEUS, "prometheus", "Prometheus Status")}
        </>
      )}
      {isOpen && <button type="button" className="mobile-backdrop" aria-label="Close navigation" onClick={onClose} style={{ display: "none" }} />}
    </aside>
  );
}

export default Sidebar;
