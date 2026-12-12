import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { getHospitalOptions } from '../api/auth';
import Button from '../components/common/Button';
import { BrandLogo } from '../components/common/AppIcon.jsx';
import AddressPicker from '../components/common/AddressPicker';
import { homeForRole } from '../utils/roles';

const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ROLE_OPTIONS = [
  { value: 'HOSPITAL_STAFF', label: 'Hospital Staff', description: 'Request and coordinate blood for your facility.' },
  { value: 'USER', label: 'Blood Donor', description: 'Get alerted when someone near you needs your blood group.' },
  { value: 'BLOOD_BANK_STAFF', label: 'Blood Bank', description: 'List your blood bank, manage stock and answer requests.' },
  { value: 'ADMIN', label: 'Administrator', description: 'Manage users, system operations, and observability.' },
];

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('HOSPITAL_STAFF');
  const [adminSignupKey, setAdminSignupKey] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [f, setF] = useState({
    name: '', age: '', blood_group: 'O+', city: '', district: '', state: '', pin_code: '', latitude: '', longitude: '',
    organization_name: '', address: '', contact_number: '',
  });
  const [stock, setStock] = useState({});
  const [hospitals, setHospitals] = useState([]);
  const [hospitalChoice, setHospitalChoice] = useState(''); // a hospital id, or 'NEW' when it is not listed
  useEffect(() => {
    if (role !== 'HOSPITAL_STAFF') return undefined;
    let alive = true;
    Promise.resolve(getHospitalOptions()).then((h) => { if (alive) setHospitals(h || []); }).catch(() => {});
    return () => { alive = false; };
  }, [role]);
  const newHospital = hospitalChoice === 'NEW' || (hospitals.length === 0 && hospitalChoice === '');
  const setField = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  // Picking an address (or detecting it) fills the address text, city/state/pin and the hidden coordinates.
  const onPick = (p) => setF((prev) => {
    if (p.partial) return { ...prev, latitude: p.latitude ?? prev.latitude, longitude: p.longitude ?? prev.longitude };
    return {
      ...prev,
      address: p.address || prev.address,
      city: p.city || prev.city,
      district: p.district || prev.district,
      state: p.state || prev.state,
      pin_code: p.pin_code || prev.pin_code,
      latitude: String(p.latitude), longitude: String(p.longitude),
    };
  });
  // typing again invalidates the previously picked point
  const onAddressText = (v) => setF((prev) => ({ ...prev, address: v, latitude: '', longitude: '' }));

  const buildExtra = () => {
    const lat = parseFloat(f.latitude);
    const lon = parseFloat(f.longitude);
    if (role === 'USER') {
      return { name: f.name.trim(), age: parseInt(f.age, 10), blood_group: f.blood_group, city: f.city.trim(), district: f.district, state: f.state, pin_code: f.pin_code, address: f.address.trim(), latitude: lat, longitude: lon };
    }
    if (role === 'BLOOD_BANK_STAFF') {
      const initial_stock = {};
      Object.entries(stock).forEach(([g, v]) => { const n = parseInt(v, 10); if (n > 0) initial_stock[g] = n; });
      return { organization_name: f.organization_name.trim(), address: f.address.trim(), city: f.city.trim(), district: f.district, state: f.state, pin_code: f.pin_code, latitude: lat, longitude: lon, contact_number: f.contact_number.trim(), initial_stock };
    }
    if (role === 'HOSPITAL_STAFF' && !newHospital) {
      return { hospital_id: parseInt(hospitalChoice, 10) };
    }
    if (role === 'HOSPITAL_STAFF' && f.organization_name.trim()) {
      return { organization_name: f.organization_name.trim(), address: f.address.trim(), latitude: Number.isFinite(lat) ? lat : undefined, longitude: Number.isFinite(lon) ? lon : undefined };
    }
    return {};
  };

  const addressPicker = (label) => (
    <AddressPicker id="su-address" label={label} value={f.address} onTextChange={onAddressText} onPick={onPick}
      latitude={f.latitude} longitude={f.longitude} required />
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters in length.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (role === 'ADMIN' && !adminSignupKey.trim()) {
      setError('Enter the admin setup key to create an administrator account.');
      return;
    }

    const needsLocation = role === 'USER' || role === 'BLOOD_BANK_STAFF';
    if (needsLocation && (!Number.isFinite(parseFloat(f.latitude)) || !Number.isFinite(parseFloat(f.longitude)))) {
      setError('Please choose your address from the suggestions, or use your current location.');
      return;
    }
    if (role === 'USER' && (!f.name.trim() || !f.age || !f.city.trim())) {
      setError('Please enter your name, age and city.');
      return;
    }
    if (role === 'BLOOD_BANK_STAFF' && (!f.organization_name.trim() || !f.address.trim() || !f.city.trim() || !f.contact_number.trim())) {
      setError('Please enter the blood bank name, address, city and contact number.');
      return;
    }

    if (role === 'HOSPITAL_STAFF' && !newHospital && !hospitalChoice) {
      setError('Please select your hospital.');
      return;
    }
    if (role === 'HOSPITAL_STAFF' && newHospital && !f.organization_name.trim()) {
      setError('Choose the hospital you work at, or enter its name if it is not listed.');
      return;
    }
    if (role === 'HOSPITAL_STAFF' && newHospital && (!Number.isFinite(parseFloat(f.latitude)) || !Number.isFinite(parseFloat(f.longitude)))) {
      setError('Please choose your hospital address from the suggestions.');
      return;
    }

    setLoading(true);
    try {
      await register(email, password, role, adminSignupKey, buildExtra());
      navigate(homeForRole(role), { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-shell" aria-labelledby="signup-title">
        <Link to="/" className="auth-brand" aria-label="BloodConnect home">
          <span className="auth-brand-mark"><BrandLogo size={36} /></span>
          <span>BloodConnect</span>
        </Link>

        <div className="auth-heading">
          <span className="auth-eyebrow">Secure account setup</span>
          <h1 id="signup-title">Create your account</h1>
          <p>Choose how you will use the blood coordination portal.</p>
        </div>

        <div className="auth-card">
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="signup-email">Email Address</label>
              <input
                id="signup-email"
                type="email"
                className="form-input"
                placeholder="you@hospital.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <fieldset className="form-group auth-role-fieldset">
              <legend className="form-label">Account Type</legend>
              <div className="auth-role-grid">
                {ROLE_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`auth-role-option ${role === option.value ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="signup-role"
                      value={option.value}
                      checked={role === option.value}
                      onChange={(e) => setRole(e.target.value)}
                    />
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {role === 'ADMIN' && (
              <div className="form-group auth-admin-key">
                <label className="form-label" htmlFor="admin-signup-key">Admin Setup Key</label>
                <input
                  id="admin-signup-key"
                  type="password"
                  className="form-input"
                  placeholder="Enter the setup key configured by the system owner"
                  value={adminSignupKey}
                  onChange={(e) => setAdminSignupKey(e.target.value)}
                  autoComplete="off"
                />
                <small className="form-help">
                  Required for administrator registration. Keep this key private.
                </small>
              </div>
            )}

            {role === 'USER' && (
              <>
                <div className="form-group"><label className="form-label" htmlFor="su-name">Full name</label>
                  <input id="su-name" className="form-input" value={f.name} onChange={setField('name')} /></div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <div className="form-group" style={{ flex: 1 }}><label className="form-label" htmlFor="su-age">Age</label>
                    <input id="su-age" type="number" min="18" max="65" className="form-input" value={f.age} onChange={setField('age')} /></div>
                  <div className="form-group" style={{ flex: 1 }}><label className="form-label" htmlFor="su-bg">Blood group</label>
                    <select id="su-bg" className="form-input" value={f.blood_group} onChange={setField('blood_group')}>
                      {GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>
                </div>
                <div className="form-group"><label className="form-label" htmlFor="su-city">City</label>
                  <input id="su-city" className="form-input" value={f.city} onChange={setField('city')} /></div>
                {addressPicker('Your address')}
              </>
            )}

            {role === 'BLOOD_BANK_STAFF' && (
              <>
                <div className="form-group"><label className="form-label" htmlFor="su-org">Blood bank name</label>
                  <input id="su-org" className="form-input" value={f.organization_name} onChange={setField('organization_name')} /></div>
                {addressPicker('Blood bank address')}
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <div className="form-group" style={{ flex: 1 }}><label className="form-label" htmlFor="su-bcity">City</label>
                    <input id="su-bcity" className="form-input" value={f.city} onChange={setField('city')} /></div>
                  <div className="form-group" style={{ flex: 1 }}><label className="form-label" htmlFor="su-phone">Contact number</label>
                    <input id="su-phone" className="form-input" value={f.contact_number} onChange={setField('contact_number')} /></div>
                </div>
                <div className="form-group">
                  <label className="form-label">Opening stock (units, optional)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                    {GROUPS.map((g) => (
                      <label key={g} style={{ fontSize: '0.8125rem' }}>{g}
                        <input type="number" min="0" aria-label={`Stock ${g}`} className="form-input" value={stock[g] || ''}
                          onChange={(e) => setStock((prev) => ({ ...prev, [g]: e.target.value }))} />
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {role === 'HOSPITAL_STAFF' && (
              <>
                <div className="form-group"><label className="form-label" htmlFor="su-hospital-pick">Your hospital</label>
                  <select id="su-hospital-pick" className="form-input" value={hospitalChoice} onChange={(e) => setHospitalChoice(e.target.value)}>
                    <option value="">Select the hospital you work at</option>
                    {hospitals.map((h) => <option key={h.hospital_id} value={h.hospital_id}>{h.name}</option>)}
                    <option value="NEW">My hospital is not listed</option>
                  </select>
                  <small className="form-help">Your requests will always go out for this hospital.</small></div>
                {newHospital && (
                  <>
                    <div className="form-group"><label className="form-label" htmlFor="su-hosp">Hospital name</label>
                      <input id="su-hosp" className="form-input" value={f.organization_name} onChange={setField('organization_name')} /></div>
                    {addressPicker('Hospital address')}
                  </>
                )}
              </>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="signup-password">Password</label>
              <input
                id="signup-password"
                type="password"
                className="form-input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="signup-confirm-password">Confirm Password</label>
              <input
                id="signup-confirm-password"
                type="password"
                className="form-input"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
              Create Account
            </Button>
          </form>

          <div className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>

        <Link to="/" className="auth-back">&larr; Back to public homepage</Link>
      </section>
    </main>
  );
}
