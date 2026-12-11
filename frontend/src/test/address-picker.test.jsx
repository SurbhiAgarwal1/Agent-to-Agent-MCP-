import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../api/geo', () => ({
  searchAddress: vi.fn(async () => ({ results: [{ label: 'Koramangala, Bengaluru, Karnataka', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pin_code: '560034', latitude: 12.93, longitude: 77.62 }] })),
  reverseAddress: vi.fn(async () => ({ label: 'MG Road, Bengaluru', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pin_code: '560001', latitude: 12.97, longitude: 77.6 })),
}));
import AddressPicker from '../components/common/AddressPicker.jsx';

function Harness({ onPickSpy }) {
  const [v, setV] = useState('');
  return <AddressPicker value={v} onTextChange={setV} onPick={(p) => { onPickSpy(p); setV(p.address); }} />;
}

describe('AddressPicker', () => {
  it('typing shows suggestions and choosing one returns address and coordinates', async () => {
    const spy = vi.fn();
    render(<Harness onPickSpy={spy} />);
    fireEvent.change(screen.getByLabelText('Address'), { target: { value: 'Koramangala' } });
    fireEvent.click(await screen.findByText('Koramangala, Bengaluru, Karnataka', {}, { timeout: 2000 }));
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ city: 'Bengaluru', latitude: 12.93, longitude: 77.62 }));
  });

  it('current location turns coordinates into an address in words', async () => {
    const spy = vi.fn();
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 12.97, longitude: 77.6 } }) } });
    render(<Harness onPickSpy={spy} />);
    fireEvent.click(screen.getByText('Use my current location'));
    await waitFor(() => expect(spy).toHaveBeenCalledWith(expect.objectContaining({ address: 'MG Road, Bengaluru', pin_code: '560001' })));
  });

  it('explains when the page is not secure', () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false });
    render(<Harness onPickSpy={vi.fn()} />);
    fireEvent.click(screen.getByText('Use my current location'));
    expect(screen.getByText(/secure \(https\)/)).toBeInTheDocument();
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  });
});
