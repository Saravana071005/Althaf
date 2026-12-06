import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, KeyRound } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAdmin } from '../context/AdminContext';

export default function LoginPage() {
  const { user, login, health, showToast } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();

  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (user) {
    return <Navigate to={location.state?.from || '/dashboard'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!adminId.trim() || !password) {
      setErrorMsg('Please enter both Admin ID and Password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(adminId.trim(), password);
      showToast('Signed in to Altaf Food Court Master Control.', 'success');
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
          <BrandLogo size="md" subtitle="Master Control Center" />
          <h1
            style={{
              margin: '1rem 0 0.35rem',
              fontFamily: 'var(--font-display)',
              fontSize: '1.6rem',
              color: 'var(--color-burgundy-dark)',
            }}
          >
            Owner &amp; Kitchen Sign In
          </h1>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.45rem' }}>
            <span className={`badge ${health?.dbConnected ? 'badge-available' : 'badge-limited'}`}>
              {health?.dbConnected
                ? 'Connected to Shared Backend & MongoDB'
                : health?.error || 'Checking Shared Backend Status...'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="admin-id" className="form-label">Admin ID</label>
            <input
              id="admin-id"
              type="text"
              className="input-field"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="ALTAF-ADMIN"
              autoComplete="username"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-pass"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                style={{ paddingRight: '2.7rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '0.6rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMsg ? <div className="form-error" role="alert" style={{ fontWeight: 600 }}>{errorMsg}</div> : null}

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ width: '100%' }}>
            <Lock size={17} />
            {submitting ? 'Authenticating...' : 'Login to Master Control'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.2rem',
            padding: '0.85rem 1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-ivory)',
            border: '1px dashed var(--color-gold)',
            fontSize: '0.84rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <strong style={{ color: 'var(--color-burgundy-dark)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <KeyRound size={14} /> Default Seeded Credentials
            </strong>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setAdminId('ALTAF-ADMIN');
                setPassword('Altaf@2026');
                setErrorMsg('');
              }}
            >
              Fill Default
            </button>
          </div>
          <div>Admin ID: <code>ALTAF-ADMIN</code> • Password: <code>Altaf@2026</code></div>
        </div>
      </div>
    </div>
  );
}
