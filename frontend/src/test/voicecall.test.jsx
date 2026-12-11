import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../api/calling', () => ({
  dispatchVoiceCall: vi.fn(async () => ({ call_id: 'c1', tts_script: 'First sentence. Second sentence. Third sentence.' })),
  sendVoiceWebhook: vi.fn(async () => ({})),
}));

import { useVoiceCall } from '../components/coordination/VoiceCall.jsx';

function Harness() {
  const { start, modal } = useVoiceCall({ request: { request_id: 1, hospital_id: 1, blood_group: 'O+', units_required: 2, urgency: 'HIGH' }, hospitalName: 'City Hospital' });
  return <div><button onClick={() => start({ source_type: 'DONOR', source_id: 1, name: 'Asha' })}>go</button>{modal}</div>;
}

describe('voice call: End call really stops the voice', () => {
  let spoken; let utterances;
  beforeEach(() => {
    spoken = []; utterances = [];
    class U { constructor(t) { this.text = t; utterances.push(this); } }
    window.SpeechSynthesisUtterance = U;
    window.speechSynthesis = {
      speak: vi.fn((u) => spoken.push(u.text)),
      // like real browsers: cancelling the current utterance fires its error handler
      cancel: vi.fn(() => { const u = utterances[utterances.length - 1]; if (u && u.onerror) { const f = u.onerror; u.onerror = null; u.onend = null; f(); } }),
    };
  });

  it('does not speak the next sentences after End call', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByText('go'));
    await waitFor(() => expect(spoken.length).toBe(1));          // first sentence started
    fireEvent.click(screen.getByText('End call'));
    await new Promise((r) => setTimeout(r, 50));
    expect(spoken.length).toBe(1);                                // nothing else was queued
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
