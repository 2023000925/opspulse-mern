import { useState } from 'react';
import { Save, UserCircle } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    if (newPassword && newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = { name: name.trim(), email: email.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const { data } = await api.put('/users/profile', payload);
      updateUser(data.user);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Profile</h1>
          <p className="page-subtitle">Manage your personal details and password.</p>
        </div>
      </div>

      <div className="card" style={{ padding: 26 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            paddingBottom: 18,
            marginBottom: 20,
            borderBottom: '1px solid #e2e8f0'
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <UserCircle size={30} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{user?.name}</div>
            <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
              Role: <strong style={{ textTransform: 'uppercase' }}>{user?.role}</strong> &bull; Joined{' '}
              {formatDateTime(user?.createdAt)}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: '0.86rem',
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="prof-name" className="form-label">Full Name</label>
            <input
              id="prof-name"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-email" className="form-label">Email Address</label>
            <input
              id="prof-email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '20px 0' }} />

          <h3 style={{ margin: '0 0 12px', fontSize: '0.96rem', fontWeight: 700 }}>
            Change Password (Optional)
          </h3>

          <div className="form-group">
            <label htmlFor="prof-cur-pw" className="form-label">Current Password</label>
            <input
              id="prof-cur-pw"
              type="password"
              className="form-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Required only if setting a new password"
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-new-pw" className="form-label">New Password</label>
            <input
              id="prof-new-pw"
              type="password"
              className="form-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
