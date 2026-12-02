import React from "react";

const TONES = {
  crimson: { fg: "#a61b2b", bg: "#fdecee" },
  indigo: { fg: "#4f46e5", bg: "#eef2ff" },
  amber: { fg: "#d97706", bg: "#fef3c7" },
  emerald: { fg: "#16a34a", bg: "#dcfce7" },
  blue: { fg: "#2563eb", bg: "#dbeafe" },
  violet: { fg: "#7c3aed", bg: "#f3e8ff" },
  teal: { fg: "#0d9488", bg: "#ccfbf1" },
  orange: { fg: "#ea580c", bg: "#ffedd5" },
  slate: { fg: "#475569", bg: "#f1f5f9" },
};

const DEFAULT_TONE = {
  dashboard: "indigo",
  droplet: "crimson",
  clipboard: "indigo",
  bell: "amber",
  user: "indigo",
  inventory: "blue",
  donations: "crimson",
  heart: "crimson",
  history: "amber",
  clock: "amber",
  hospital: "blue",
  users: "indigo",
  logs: "teal",
  agents: "violet",
  shield: "blue",
  check: "emerald",
  box: "amber",
  inbox: "blue",
  lock: "amber",
  award: "amber",
  pause: "slate",
  bolt: "amber",
  phone: "blue",
  pin: "crimson",
  chat: "indigo",
  compass: "blue",
  alert: "crimson",
  plus: "crimson",
  grafana: "teal",
  jaeger: "violet",
  prometheus: "orange",
  menu: "current",
  logout: "current",
  close: "crimson",
  bank: "blue",
};

export function iconTheme(name, tone) {
  if (tone === "current") return { fg: "currentColor", bg: "transparent" };
  return TONES[tone || DEFAULT_TONE[name] || "crimson"] || TONES.crimson;
}

export function AppIcon({ name, size = 18, tone, className = "", style }) {
  const { fg } = iconTheme(name, tone);
  const svgProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: fg,
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    style: { display: "block", flexShrink: 0, ...style },
    "aria-hidden": "true",
  };
  const tint = { fill: fg, fillOpacity: 0.16 };

  switch (name) {
    case "dashboard":
      return (
        <svg {...svgProps}>
          <rect x="3" y="3" width="7.5" height="7.5" rx="2" {...tint} />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" {...tint} />
        </svg>
      );
    case "droplet":
      return (
        <svg {...svgProps}>
          <path d="M12 2.6C12 2.6 5.5 9.8 5.5 14.3a6.5 6.5 0 0 0 13 0C18.5 9.8 12 2.6 12 2.6z" {...tint} />
          <path d="M9.5 14.8a2.7 2.7 0 0 0 2.2 2.4" />
        </svg>
      );
    case "clipboard":
      return (
        <svg {...svgProps}>
          <path d="M9 3.5h6a1 1 0 0 1 1 1v1.5H8V4.5a1 1 0 0 1 1-1z" {...tint} />
          <path d="M16 4.5h2a2 2 0 0 1 2 2V19a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19V6.5a2 2 0 0 1 2-2h2" {...tint} />
          <path d="M8.5 11.5h7M8.5 15.5h5" />
        </svg>
      );
    case "bell":
      return (
        <svg {...svgProps}>
          <path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.8 8.5-2.8 8.5h17.6S18 15 18 8.5z" {...tint} />
          <path d="M13.8 20.5a2 2 0 0 1-3.6 0" />
        </svg>
      );
    case "user":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="8" r="4" {...tint} />
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" {...tint} />
        </svg>
      );
    case "inventory":
    case "box":
      return (
        <svg {...svgProps}>
          <path d="M12 2.8L20.5 7.5v9L12 21.2 3.5 16.5v-9L12 2.8z" {...tint} />
          <path d="M3.5 7.5L12 12l8.5-4.5M12 12v9.2" />
        </svg>
      );
    case "donations":
    case "heart":
      return (
        <svg {...svgProps}>
          <path d="M12 20.5s-7.5-4.6-9.2-9.2A5.2 5.2 0 0 1 12 6.8a5.2 5.2 0 0 1 9.2 4.5c-1.7 4.6-9.2 9.2-9.2 9.2z" {...tint} />
        </svg>
      );
    case "history":
    case "clock":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <path d="M12 7.5v4.8l3.2 2" />
        </svg>
      );
    case "hospital":
      return (
        <svg {...svgProps}>
          <path d="M4.5 21V5.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V21" {...tint} />
          <path d="M2.5 21h19M12 7.5v6M9 10.5h6" />
        </svg>
      );
    case "bank":
      return (
        <svg {...svgProps}>
          <path d="M3 9.5L12 4l9 5.5H3z" {...tint} />
          <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
        </svg>
      );
    case "users":
      return (
        <svg {...svgProps}>
          <circle cx="9" cy="8" r="3.5" {...tint} />
          <path d="M2.5 20a6.5 6.5 0 0 1 13 0" {...tint} />
          <path d="M16 4.8a3.4 3.4 0 0 1 0 6.4M18 14a5.5 5.5 0 0 1 3.5 6" />
        </svg>
      );
    case "logs":
      return (
        <svg {...svgProps}>
          <path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8L14 2.5z" {...tint} />
          <path d="M14 2.5V8h5.5M8.5 12.5h7M8.5 16.5h5" />
        </svg>
      );
    case "agents":
      return (
        <svg {...svgProps}>
          <rect x="6" y="6" width="12" height="12" rx="3" {...tint} />
          <circle cx="12" cy="12" r="2" fill={fg} stroke="none" />
          <path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5" />
        </svg>
      );
    case "shield":
      return (
        <svg {...svgProps}>
          <path d="M12 2.8l7.5 3.2v5.8c0 4.8-3.2 8.2-7.5 9.6-4.3-1.4-7.5-4.8-7.5-9.6V6L12 2.8z" {...tint} />
          <path d="M9.2 12.2l2 2 3.8-4" />
        </svg>
      );
    case "check":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <path d="M8.5 12.3l2.4 2.4 4.8-5" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...svgProps}>
          <path d="M4 13l2-8h12l2 8v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6z" {...tint} />
          <path d="M4 13h4.5l1.5 2.5h4l1.5-2.5H20" />
        </svg>
      );
    case "lock":
      return (
        <svg {...svgProps}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" {...tint} />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          <circle cx="12" cy="15.5" r="1.2" fill={fg} stroke="none" />
        </svg>
      );
    case "award":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="9" r="5.5" {...tint} />
          <path d="M8.8 14l-1.3 7 4.5-2.2 4.5 2.2-1.3-7" />
        </svg>
      );
    case "pause":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <path d="M10 9v6M14 9v6" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...svgProps}>
          <path d="M13 2.5L4.5 13.5H12l-1 8 8.5-11H12l1-8z" {...tint} />
        </svg>
      );
    case "phone":
      return (
        <svg {...svgProps}>
          <path d="M6.6 3.5h3l1.4 4-2 1.6a13 13 0 0 0 5.9 5.9l1.6-2 4 1.4v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7 2 2 0 0 1 6.6 3.5z" {...tint} />
        </svg>
      );
    case "pin":
      return (
        <svg {...svgProps}>
          <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z" {...tint} />
          <circle cx="12" cy="10" r="2.2" fill={fg} stroke="none" />
        </svg>
      );
    case "chat":
      return (
        <svg {...svgProps}>
          <path d="M4.5 5.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4.5 3.5V7.5a2 2 0 0 1 2-2z" {...tint} />
          <path d="M8.5 10.5h7M8.5 13.5h4.5" />
        </svg>
      );
    case "compass":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <polygon points="15.8,8.2 13.6,13.6 8.2,15.8 10.4,10.4" fill={fg} fillOpacity="0.28" />
        </svg>
      );
    case "alert":
      return (
        <svg {...svgProps}>
          <path d="M12 3.2l9.2 16.3a1.2 1.2 0 0 1-1 1.8H3.8a1.2 1.2 0 0 1-1-1.8L12 3.2z" {...tint} />
          <path d="M12 9.5v4.5M12 17.5h.01" />
        </svg>
      );
    case "plus":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "grafana":
      return (
        <svg {...svgProps}>
          <rect x="3" y="4" width="18" height="16" rx="3" {...tint} />
          <path d="M6 13h2.8l2.2-5 2.6 8 2-4H18" />
        </svg>
      );
    case "jaeger":
      return (
        <svg {...svgProps}>
          <circle cx="10.8" cy="10.8" r="6.8" {...tint} />
          <path d="M20.5 20.5l-4.8-4.8M8.5 10.8h4.6" />
        </svg>
      );
    case "prometheus":
      return (
        <svg {...svgProps}>
          <rect x="4" y="12" width="3.5" height="8" rx="1" {...tint} />
          <rect x="10.25" y="5" width="3.5" height="15" rx="1" {...tint} />
          <rect x="16.5" y="9" width="3.5" height="11" rx="1" {...tint} />
        </svg>
      );
    case "menu":
      return (
        <svg {...svgProps}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case "logout":
      return (
        <svg {...svgProps}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
    case "close":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" {...tint} />
          <path d="M9 9l6 6M15 9l-6 6" />
        </svg>
      );
    default:
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="8" {...tint} />
        </svg>
      );
  }
}

export function BrandLogo({ size = 28, className = "" }) {
  const uid = React.useId().replace(/:/g, "");
  const leftId = `bcDropL-${uid}`;
  const rightId = `bcDropR-${uid}`;
  const clipId = `bcDropClip-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ display: "block", flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={leftId} x1="48" y1="24" x2="128" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A61B2B" />
          <stop offset="100%" stopColor="#7F1220" />
        </linearGradient>
        <linearGradient id={rightId} x1="128" y1="24" x2="208" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#A61B2B" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M128 24C128 24 56 104.5 56 156C56 195.8 88.2 228 128 228C167.8 228 200 195.8 200 156C200 104.5 128 24 128 24Z" />
        </clipPath>
      </defs>
      <rect width="256" height="256" rx="56" fill="#FFFFFF" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="48" y="20" width="80" height="212" fill={`url(#${leftId})`} />
        <rect x="128" y="20" width="80" height="212" fill={`url(#${rightId})`} />
      </g>
      <path d="M40 156H80" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
      <path d="M176 156H216" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
      <circle cx="94" cy="156" r="14" fill="#A61B2B" stroke="#FFFFFF" strokeWidth="8" />
      <circle cx="162" cy="156" r="14" fill="#E11D48" stroke="#FFFFFF" strokeWidth="8" />
      <path d="M108 156H118L126 132L134 176L142 156H148" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default AppIcon;
