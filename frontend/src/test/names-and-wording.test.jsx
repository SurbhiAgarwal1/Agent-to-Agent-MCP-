import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mockUseAuth = vi.fn();
vi.mock('../hooks/useAuth', () => ({ default: () => mockUseAuth(), useAuth: () => mockUseAuth() }));
vi.mock('../api/admin', () => ({ listAuditLogs: vi.fn(async () => []) }));
vi.mock('../components/coordination/HospitalAlertsPanel', () => ({ default: () => <div>alerts</div> }));

import ProfilePage from '../pages/ProfilePage.jsx';
import NotificationsPage from '../pages/NotificationsPage.jsx';
import { Navbar } from '../components/layout/Navbar.jsx';

const donor = { id: 2, email: 'donor123@gmail.com', role: 'USER', name: 'Asha Rao', details: { blood_group: 'O+', city: 'Bengaluru' } };

describe('real names are shown', () => {
  beforeEach(() => mockUseAuth.mockReset());

  it('profile shows the donor name, blood group and city, not just an ID', () => {
    mockUseAuth.mockReturnValue({ user: donor, logout: vi.fn() });
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('Donor')).toBeInTheDocument();
    expect(screen.getByText('O+')).toBeInTheDocument();
    expect(screen.queryByText(/Pending/)).toBeNull();
    expect(screen.queryByText(/User ID/)).toBeNull();
  });

  it('profile shows the blood bank name for bank staff', () => {
    mockUseAuth.mockReturnValue({ user: { id: 4, email: 'bloodbank123@gmail.com', role: 'BLOOD_BANK_STAFF', name: 'Lifeline Blood Bank', organization: 'Lifeline Blood Bank', details: { city: 'Mysuru' } }, logout: vi.fn() });
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);
    expect(screen.getAllByText('Lifeline Blood Bank').length).toBeGreaterThan(0);
    expect(screen.getByText('Blood bank staff')).toBeInTheDocument();
  });

  it('header shows the name instead of the email', () => {
    mockUseAuth.mockReturnValue({ user: donor, logout: vi.fn() });
    render(<MemoryRouter><Navbar /></MemoryRouter>);
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    expect(screen.queryByText('donor123@gmail.com')).toBeNull();
  });
});

describe('hospital staff do not see agent jargon', () => {
  it('notifications page uses plain words for hospital staff', () => {
    mockUseAuth.mockReturnValue({ user: { id: 3, email: 'h@x.com', role: 'HOSPITAL_STAFF', name: 'City Hospital' } });
    const { container } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Notifications' })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/A2A|agent|protocol|pipeline|NotificationAgent/i);
  });

  it('admins still see the technical wording', () => {
    mockUseAuth.mockReturnValue({ user: { id: 1, email: 'a@x.com', role: 'ADMIN' } });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByText(/A2A system/)).toBeInTheDocument();
  });
});
