import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import AppIcon from "../common/AppIcon.jsx";

const BELL_TARGET = { HOSPITAL_STAFF: "/notifications", ADMIN: "/notifications", USER: "/donor/notifications", BLOOD_BANK_STAFF: "/bank/requests" };

// Longest matching path wins, so "/blood-requests/new" is "Raise a request" and not "Blood requests".
const TITLES = [
  ["/dashboard", "Dashboard"], ["/admin/agents", "Agent console"], ["/admin/memberships", "Hospitals & banks"], ["/admin/users", "Users & roles"],
  ["/admin/audit-logs", "System logs"], ["/admin", "Admin overview"], ["/blood-requests/new", "Raise a blood request"], ["/blood-requests", "Blood requests"],
  ["/bank/inventory", "Blood inventory"], ["/bank/requests", "Incoming requests"], ["/bank/donations", "Donations"], ["/bank", "Blood bank dashboard"],
  ["/donor/notifications", "Requests for you"], ["/donor/history", "Donation history"], ["/donor", "Donor dashboard"],
  ["/notifications", "Notifications"], ["/profile", "My profile"],
];

function pageTitle(pathname) {
  const hit = TITLES.filter(([p]) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? hit[1] : "BloodConnect";
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function Navbar({ onToggleSidebar, isSidebarOpen = false, bell = 0 }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const name = user?.name || (user?.email || "").split("@")[0];
  const initial = (name || "?").charAt(0).toUpperCase();
  const isHome = ["/dashboard", "/admin", "/bank", "/donor"].includes(pathname);
  return (
    <header className="bc-top">
      {onToggleSidebar && (
        <button type="button" className="bc-menu" onClick={onToggleSidebar} aria-label={isSidebarOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isSidebarOpen} aria-controls="app-sidebar"><AppIcon name="menu" size={18} tone="current" /></button>
      )}
      <div className="bc-titlebox">
        <span className="bc-eyebrow">{isHome && name ? `${greeting()}, ${name}` : "BloodConnect"}</span>
        <span className="bc-title">{pageTitle(pathname)}</span>
      </div>
      <span className="spacer" />
      <Link to={BELL_TARGET[user?.role] || "/dashboard"} className="bc-bell" aria-label="Notifications">
        <AppIcon name="bell" size={18} />{bell > 0 && <span className="dot">{bell}</span>}
      </Link>
      {user && (
        <div className="bc-user">
          <span className="bc-avatar" aria-hidden="true">{initial}</span>
          <span><span className="bc-user-name">{user.name || user.email}</span><small>{user.role === "USER" ? "donor" : user.role?.replaceAll("_", " ").toLowerCase()}</small></span>
        </div>
      )}
      <button type="button" className="bc-logout" onClick={logout}>Log out <AppIcon name="logout" size={15} tone="current" /></button>
    </header>
  );
}

export default Navbar;
