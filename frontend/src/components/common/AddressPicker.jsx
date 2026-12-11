import React, { useEffect, useRef, useState } from 'react';
import Button from './Button';
import { searchAddress, reverseAddress } from '../../api/geo';

/**
 * Address in words, like a delivery app: type to get suggestions, or press "Use my current location".
 * Latitude/longitude are filled in behind the scenes. onPick receives:
 *   { address, city, district, state, pin_code, latitude, longitude }
 * Manual coordinates only appear if the address service is down, so nobody gets stuck.
 */
export default function AddressPicker({ id = 'address', label = 'Address', value, onTextChange, onPick, latitude, longitude, required = false }) {
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [serviceDown, setServiceDown] = useState(false);
  const [manual, setManual] = useState(false);
  const picked = useRef(value || '');
  const seq = useRef(0);

  useEffect(() => {
    const q = (value || '').trim();
    if (q.length < 3 || q === picked.current) { setOptions([]); return undefined; }
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const r = await searchAddress(q);
        if (mine !== seq.current) return;
        setOptions(r?.results || []);
        setOpen(true);
        setServiceDown(false);
      } catch (e) {
        if (mine !== seq.current) return;
        setOptions([]);
        setServiceDown(true);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [value]);

  const choose = (o) => {
    picked.current = o.label;
    setOptions([]); setOpen(false); setMsg('');
    onPick({ address: o.label, city: o.city, district: o.district, state: o.state, pin_code: o.pin_code, latitude: o.latitude, longitude: o.longitude });
  };

  const useMyLocation = () => {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setMsg('Your browser only shares location on secure (https) pages. Please type your address instead.');
      return;
    }
    if (!navigator.geolocation) { setMsg('Location is not available in this browser. Please type your address.'); return; }
    setBusy(true); setMsg('Finding your location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const a = await reverseAddress(lat.toFixed(5), lon.toFixed(5));
          choose(a);
          setMsg('We found your address. You can edit it if needed.');
        } catch (e) {
          // location known but no address text: keep the coordinates so the account still works
          onPick({ address: value || '', city: '', district: '', state: '', pin_code: '', latitude: lat, longitude: lon });
          setMsg('Location detected, but we could not turn it into an address. Please type your address too.');
        } finally { setBusy(false); }
      },
      () => { setBusy(false); setMsg('Could not read your location. Please allow location access, or type your address.'); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const hasPoint = Number.isFinite(parseFloat(latitude)) && Number.isFinite(parseFloat(longitude));

  return (
    <div className="form-group" style={{ position: 'relative' }}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <input
          id={id}
          className="form-input"
          style={{ flex: 1, minWidth: 200 }}
          placeholder="Area, street or landmark, city"
          autoComplete="off"
          value={value || ''}
          required={required}
          onChange={(e) => { onTextChange(e.target.value); picked.current = ''; }}
          onFocus={() => options.length && setOpen(true)}
        />
        <Button type="button" variant="outline" onClick={useMyLocation} disabled={busy}>Use my current location</Button>
      </div>

      {open && options.length > 0 && (
        <ul role="listbox" aria-label="Address suggestions" className="address-suggestions"
          style={{ listStyle: 'none', margin: '0.25rem 0 0', padding: 0, border: '1px solid var(--border-color)', borderRadius: 8, background: '#fff', maxHeight: 220, overflowY: 'auto' }}>
          {options.map((o, i) => (
            <li key={`${o.label}-${i}`} role="option" aria-selected="false">
              <button type="button" onClick={() => choose(o)}
                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.6rem 0.8rem', border: 0, background: 'transparent', cursor: 'pointer', fontSize: '0.875rem' }}>
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {msg && <small className="form-help">{msg}</small>}
      {hasPoint && !msg && <small className="form-help">Location saved from your address.</small>}
      {!hasPoint && value && !open && options.length === 0 && !serviceDown && value.trim().length >= 3 && (
        <small className="form-help">Pick one of the suggestions, or use your current location.</small>
      )}

      {serviceDown && (
        <small className="form-help">
          Address search is not available right now.{' '}
          <button type="button" onClick={() => setManual(true)} style={{ border: 0, background: 'none', padding: 0, color: 'var(--color-primary, #9b1c1c)', cursor: 'pointer', textDecoration: 'underline' }}>
            Enter coordinates instead
          </button>
        </small>
      )}
      {manual && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <input aria-label="Latitude" className="form-input" placeholder="Latitude" defaultValue={latitude || ''}
            onChange={(e) => onPick({ latitude: e.target.value, longitude, partial: true })} />
          <input aria-label="Longitude" className="form-input" placeholder="Longitude" defaultValue={longitude || ''}
            onChange={(e) => onPick({ latitude, longitude: e.target.value, partial: true })} />
        </div>
      )}
    </div>
  );
}
