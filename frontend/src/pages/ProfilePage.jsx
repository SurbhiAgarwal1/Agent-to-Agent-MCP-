import React from 'react';
import useAuth from '../hooks/useAuth';
import Card from '../components/common/Card';
import { PageHeader } from '../components/bc';
import Button from '../components/common/Button';

export default function ProfilePage() {
  const { user, logout } = useAuth();

  const role = user?.role ? user.role.toUpperCase() : 'USER';
  const roleLabel = { USER: 'Donor', HOSPITAL_STAFF: 'Hospital staff', BLOOD_BANK_STAFF: 'Blood bank staff', ADMIN: 'Administrator' }[role] || role;
  const details = user?.details || {};
  const rows = [
    ['Name', user?.name || (user?.email || '').split('@')[0]],
    ['Email', user?.email],
    ['Account type', roleLabel],
    user?.organization && user.organization !== user?.name ? ['Organization', user.organization] : null,
    details.blood_group ? ['Blood group', details.blood_group] : null,
    details.city ? ['City', details.city] : null,
    details.address ? ['Address', details.address] : null,
    details.contact_number ? ['Contact', details.contact_number] : null,
  ].filter(Boolean);

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto' }}>
      <PageHeader icon="user" title="Profile" subtitle="Your account details." />

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <Card title="Account Details">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', rowGap: '1rem', columnGap: '1rem', fontSize: '0.9375rem' }}>
            {rows.map(([label, value]) => (
              <React.Fragment key={label}>
                <div className="text-secondary" style={{ fontWeight: 600 }}>{label}:</div>
                <div>{label === 'Name' || label === 'Email' ? <strong>{value}</strong> : value}</div>
              </React.Fragment>
            ))}
            <div className="text-secondary" style={{ fontWeight: 600 }}>Status:</div>
            <div><span className="badge badge-success">Active</span></div>
          </div>
        </Card>

        <Card title="Account Actions">
          <p className="text-secondary" style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>
            Sign out of your account on this device.
          </p>
          <Button variant="danger" onClick={logout}>
            Sign Out
          </Button>
        </Card>
      </div>
    </div>
  );
}
