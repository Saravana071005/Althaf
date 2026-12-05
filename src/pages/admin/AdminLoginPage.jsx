import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ArrowLeft, KeyRound } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { DEMO_ADMIN_CREDENTIALS } from '../../data/demoSettings';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import '../../components/admin/AdminLayout.css';

export default function AdminLoginPage() {
  useDocumentTitle('Admin Login');
  const { isAdminAuthenticated, loginAdmin, showToast } = useRestaurant();
  const navigate = useNavigate();
  const location = useLocation();

  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (isAdminAuthenticated) {
    const dest = location.state?.from || '/admin/dashboard';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!adminId.trim() || !password) {
      setErrorMsg('Please enter both Admin ID and Password.');
      return;
    }
    const result = loginAdmin(adminId, password);
    if (result.success) {
      showToast('Signed in to Altaf Food Court Demo Admin.', 'success');
      navigate(location.state?.from || '/admin/dashboard', { replace: true });
    } else {
      setErrorMsg(result.error);
    }
  };

  const fillDemoCredentials = () => {
    setAdminId(DEMO_ADMIN_CREDENTIALS.adminId);
    setPassword(DEMO_ADMIN_CREDENTIALS.password);
    setErrorMsg('');
  };

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
          <BrandLogo size="md" subtitle="Owner Admin & Kitchen Portal" />
          <h1
            style={{
              margin: '1.1rem 0 0.35rem',
              fontFamily: 'var(--font-display)',
              fontSize: '1.6rem',
              color: 'var(--color-burgundy-dark)',
            }}
          >
            Staff Demo Sign In
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-muted)' }}>
            Frontend demonstration login (no backend authentication service)
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="admin-id" className="form-label">
              Admin ID
            </label>
            <input
              id="admin-id"
              type="text"
              className="input-field"
              placeholder="Enter Admin ID"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              autoComplete="username"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="form-label">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                style={{ paddingRight: '2.7rem' }}
                placeholder="Enter Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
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
                  padding: '0.25rem',
                  display: 'inline-flex',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMsg ? (
            <div className="form-error" role="alert" style={{ fontWeight: 600 }}>
              {errorMsg}
            </div>
          ) : null}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            <Lock size={17} />
            Login to Dashboard
          </button>
        </form>

        <div className="demo-creds-box">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              marginBottom: '0.45rem',
            }}
          >
            <strong style={{ color: 'var(--color-burgundy-dark)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <KeyRound size={14} /> Demo Credentials
            </strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemoCredentials}>
              Auto-Fill Demo
            </button>
          </div>
          <div>
            Admin ID: <code>{DEMO_ADMIN_CREDENTIALS.adminId}</code>
          </div>
          <div>
            Password: <code>{DEMO_ADMIN_CREDENTIALS.password}</code>
          </div>
        </div>

        <div style={{ marginTop: '1.15rem', textAlign: 'center' }}>
          <Link to="/" className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} />
            Back to Customer Hub
          </Link>
        </div>
      </div>
    </div>
  );
}
