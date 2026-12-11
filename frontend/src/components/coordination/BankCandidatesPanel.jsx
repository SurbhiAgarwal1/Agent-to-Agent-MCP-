import React, { useState } from 'react';
import usePolling from '../../hooks/usePolling';
import { getBankCandidates, alertBanks } from '../../api/portal';
import { Panel } from '../bc';
import { CallButton } from './VoiceCall';

const STATE = {
  not_notified: ['Not notified', 'gray'], pending: ['Waiting', 'amber'], accepted: ['Accepted', 'green'],
  rejected: ['Declined', 'gray'], declined: ['Declined', 'gray'], unavailable: ['Declined', 'gray'],
};

export default function BankCandidatesPanel({ requestId, disabled, onCall }) {
  const { data, error, refresh } = usePolling(() => getBankCandidates(requestId), 6000, [requestId]);
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  if (error && !data) return <Panel title="Nearby blood banks"><p>{error}</p></Panel>;
  if (!data) return null;
  const banks = data.banks || [];
  const fresh = banks.filter((d) => d.state === 'not_notified');
  const chosen = fresh.filter((d) => picked[d.bank_id]).map((d) => d.bank_id);
  const send = async (ids, label) => {
    setBusy(true); setNote('');
    try { const r = await alertBanks(requestId, ids); setNote(r?.message || label); setPicked({}); await refresh(); }
    catch (e) { setNote(e?.message || 'Could not notify the blood banks.'); } finally { setBusy(false); }
  };
  const nearest = fresh.slice(0, 3).map((d) => d.bank_id);
  return (
    <Panel title="Nearby blood banks"
      action={!disabled && (
        <span style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="bc-btn ghost sm" disabled={busy || chosen.length === 0} onClick={() => send(chosen, 'Selected blood banks notified.')}>
            Notify selected ({chosen.length})
          </button>
          <button type="button" className="bc-btn sm" disabled={busy || nearest.length === 0} onClick={() => send(nearest, 'Nearest blood banks notified.')}>
            Notify nearest {nearest.length || ''} bank(s)
          </button>
        </span>
      )}>
      <p className="bc-sub" style={{ marginTop: 0 }}>
        Nearest blood banks holding blood that can be given to this patient. A notified bank sees the request in its own dashboard and accepts or declines there.
      </p>
      {note && <p role="status" style={{ fontWeight: 600 }}>{note}</p>}
      {banks.length === 0 ? <p>No blood bank with compatible stock was found near this hospital.</p> : (
        <table className="bc-table">
          <thead><tr><th /><th>Blood bank</th><th>Stock</th><th>Distance</th><th>Travel</th><th>Status</th><th /></tr></thead>
          <tbody>
            {banks.map((d) => {
              const [label, tone] = STATE[d.state] || [d.state, 'gray'];
              return (
                <tr key={d.bank_id}>
                  <td>{d.state === 'not_notified' && !disabled && (
                    <input type="checkbox" aria-label={`Select ${d.name}`} checked={Boolean(picked[d.bank_id])} onChange={(e) => setPicked((p) => ({ ...p, [d.bank_id]: e.target.checked }))} />)}</td>
                  <td><strong>{d.name}</strong>{d.has_login && <span className="bc-pill bc-p-blue" style={{ marginLeft: 6 }}>Has account</span>}<br /><small>{d.city}</small></td>
                  <td>{d.units_available} unit(s) of {d.blood_group}</td>
                  <td>{d.distance_km != null ? `${Number(d.distance_km).toFixed(1)} km` : '—'}</td>
                  <td>{d.eta_minutes != null ? `~${d.eta_minutes} min` : '—'}</td>
                  <td><span className={`bc-pill bc-p-${tone}`}>{label}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{onCall && <CallButton onCall={onCall} source={{ source_type: 'BLOOD_BANK', source_id: d.bank_id, phone: d.phone, name: d.name, distance_km: d.distance_km }} />}{' '}{d.state === 'not_notified' && !disabled && (
                    <button type="button" className="bc-btn ghost sm" disabled={busy} onClick={() => send([d.bank_id], 'Blood bank notified.')}>Notify</button>)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
