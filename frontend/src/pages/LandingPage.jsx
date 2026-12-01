import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import AppIcon, { iconTheme } from '../components/common/AppIcon.jsx';

const AGENTS = [
  ['compass', 'Coordinator', 'The conductor. Runs every request from start to finish and decides what happens next.'],
  ['check', 'Requirement', 'Checks the request is complete and safe before anything is sent out.'],
  ['droplet', 'Matching', 'Finds blood banks and donors whose blood group can be given to the patient.'],
  ['pin', 'Location', 'Measures distance and travel time so the nearest source comes first.'],
  ['bell', 'Notification', 'Alerts hospitals, blood banks and donors the moment a plan is ready.'],
  ['chat', 'Communication', 'Tracks replies and waiting time, and tries the next source if nobody answers.'],
  ['phone', 'Calling', 'Phones a source with a spoken message. Press 1 to accept, 2 to decline.'],
  ['alert', 'Emergency priority', 'Reads the urgency and moves critical cases to the front of the queue.'],
];

const STEPS = [
  ['1', 'Hospital raises a request', 'Blood group, units and urgency. That is all the hospital has to type.'],
  ['2', 'Agents find the best sources', 'Compatible stock and eligible donors are matched, then ranked by distance and urgency.'],
  ['3', 'Banks and donors respond', 'Each one gets an alert in their own dashboard, or a voice call, and accepts or declines.'],
  ['4', 'Blood is on its way', 'Stock updates the moment someone accepts, and the hospital confirms delivery.'],
];

const ROLES = [
  ['hospital', 'Hospital staff', 'Raise a request, watch responses arrive live and confirm delivery.'],
  ['bank', 'Blood banks', 'See incoming requests, accept or decline, and keep inventory up to date.'],
  ['heart', 'Donors', 'Get alerted when your blood group is needed nearby and answer in one tap.'],
  ['shield', 'Administrators', 'Watch every agent, trace every request and manage who can do what.'],
];

function useTilt() {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${x * 14}deg`); el.style.setProperty('--rx', `${-y * 14}deg`);
  };
  const onLeave = () => { const el = ref.current; if (el) { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); } };
  return { ref, onMouseMove: onMove, onMouseLeave: onLeave };
}

function TiltCard({ className = '', children }) {
  const tilt = useTilt();
  return <div className={`lp-tilt ${className}`} {...tilt}>{children}</div>;
}

function HeroScene() {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', String(((e.clientX - r.left) / r.width - 0.5) * 2));
    el.style.setProperty('--my', String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };
  const onLeave = () => { const el = ref.current; if (el) { el.style.setProperty('--mx', '0'); el.style.setProperty('--my', '0'); } };
  const chips = [['droplet', 'Matching', 0], ['pin', 'Location', 72], ['bell', 'Notify', 144], ['phone', 'Calling', 216], ['compass', 'Coordinator', 288]];
  return (
    <div className="lp-scene" ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} aria-hidden="true">
      <div className="lp-glow" />
      <div className="lp-stage">
        <div className="lp-floor" />
        <div className="lp-drop">
          <svg viewBox="0 0 200 260" width="190" height="247">
            <defs>
              <linearGradient id="lpd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6b7d" /><stop offset=".55" stopColor="#c0182d" /><stop offset="1" stopColor="#6b0b18" /></linearGradient>
              <radialGradient id="lph" cx=".3" cy=".25" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
            </defs>
            <path d="M100 8 C100 8 20 108 20 166 a80 80 0 0 0 160 0 C180 108 100 8 100 8 Z" fill="url(#lpd)" />
            <path d="M100 8 C100 8 20 108 20 166 a80 80 0 0 0 160 0 C180 108 100 8 100 8 Z" fill="url(#lph)" />
            <path d="M58 176 a42 42 0 0 0 30 46" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
            <path d="M92 150 h16 M100 142 v16" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".95" />
          </svg>
        </div>
        <div className="lp-ring">
          {chips.map(([icon, label, a]) => (
            <div className="lp-chip" style={{ '--a': `${a}deg` }} key={label}><span><AppIcon name={icon} size={15} /> {label}</span></div>
          ))}
        </div>
        <div className="lp-float lp-card-a"><small>New request</small><b>O+ · 4 units</b><em className="crit">CRITICAL</em></div>
        <div className="lp-float lp-card-b"><small>Blood bank replied</small><b>Accepted</b><em>2.4 km · 8 min</em></div>
        <div className="lp-float lp-card-c"><small>Donor alerted</small><b>3 nearby</b><em>1 accepted</em></div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link to="/" className="lp-brand"><span className="lp-logo"><AppIcon name="droplet" size={20} tone="current" /></span><span><b>BloodConnect</b><small>Blood Donation Coordination Platform</small></span></Link>
        <nav className="lp-links" aria-label="Sections">
          <a href="#how">How it works</a><a href="#agents">Agents</a><a href="#roles">Who it is for</a>
        </nav>
        <div className="lp-actions">
          {isAuthenticated ? <Link to="/dashboard" className="lp-btn primary">Open Dashboard</Link> : (
            <><Link to="/login" className="lp-btn ghost">Login</Link><Link to="/signup" className="lp-btn primary">Sign Up</Link></>
          )}
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-copy">
          <span className="lp-pill"><i /> Live emergency coordination</span>
          <h1>Blood, found in <em>minutes</em>, not hours.</h1>
          <p>Coordinate urgent blood requirements with the right resources, faster. A team of cooperating agents matches compatible blood, ranks the nearest sources and alerts banks and donors while the hospital watches the answers arrive.</p>
          <div className="lp-cta">
            {isAuthenticated ? <Link to="/dashboard" className="lp-btn primary big">Open Dashboard →</Link> : (
              <><Link to="/signup" className="lp-btn primary big">Get started →</Link><Link to="/login" className="lp-btn ghost big">I already have an account</Link></>
            )}
          </div>
          <ul className="lp-facts">
            <li><b>8</b><span>cooperating agents</span></li>
            <li><b>8</b><span>blood groups matched safely</span></li>
            <li><b>Live</b><span>accept, call and confirm</span></li>
          </ul>
        </div>
        <HeroScene />
      </section>

      <section className="lp-section" id="how">
        <h2>How a request travels</h2>
        <p className="lp-lead">From the first click to confirmed delivery, every step is tracked.</p>
        <div className="lp-steps">
          {STEPS.map(([n, t, d]) => (<TiltCard className="lp-step" key={n}><span className="lp-num">{n}</span><h3>{t}</h3><p>{d}</p></TiltCard>))}
        </div>
      </section>

      <section className="lp-section alt" id="agents">
        <h2>Meet the agents</h2>
        <p className="lp-lead">Each agent does one job and runs on its own, so a problem in one never stops the rest.</p>
        <div className="lp-agents">
          {AGENTS.map(([i, t, d]) => (<TiltCard className="lp-agent" key={t}><span className="lp-ico" style={{ background: iconTheme(i).bg }}><AppIcon name={i} size={22} /></span><h3>{t}</h3><p>{d}</p></TiltCard>))}
        </div>
      </section>

      <section className="lp-section" id="roles">
        <h2>Built for everyone in the chain</h2>
        <div className="lp-roles">
          {ROLES.map(([i, t, d]) => (<TiltCard className="lp-role" key={t}><span className="lp-ico" style={{ background: iconTheme(i).bg }}><AppIcon name={i} size={22} /></span><h3>{t}</h3><p>{d}</p></TiltCard>))}
        </div>
      </section>

      <section className="lp-final">
        <h2>Every minute matters. Start coordinating.</h2>
        {isAuthenticated ? <Link to="/dashboard" className="lp-btn light big">Open Dashboard</Link> : (
          <Link to="/signup" className="lp-btn light big">Create your account</Link>
        )}
      </section>
      <footer className="lp-foot">BloodConnect · Blood Donation Coordination Platform</footer>
    </div>
  );
}
