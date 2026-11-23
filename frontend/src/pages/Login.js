// import React from 'react'

// function Login() {
//   return (
//     <div>
//         <h2>Hello form Login Page</h2>
//     </div>
//   )
// }

// export default Login

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Invalid email or password');
      }

      if (data.token) {
        if (rememberMe) {
          localStorage.setItem('token', data.token);
        } else {
          sessionStorage.setItem('token', data.token);
        }
      }

      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      navigate('/profile');
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setError('Password reset is not available yet.');
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Login</h1>

        <form onSubmit={handleSubmit}>
          <div style={styles.fieldGroup}>
            <label htmlFor="email" style={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@domain.com"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label htmlFor="password" style={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="•••••••••"
              minLength={6}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.optionsRow}>
            <label htmlFor="rememberMe" style={styles.checkboxLabel}>
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={styles.checkbox}
              />
              <span>Remember me</span>
            </label>

            <a
              href="#forgot-password"
              onClick={handleForgotPassword}
              style={styles.forgotLink}
            >
              Forgot password?
            </a>
          </div>

          {error && <p style={styles.errorText}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.submitButton,
              opacity: loading ? 0.75 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f6f8',
    padding: '24px',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '430px',
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    padding: '44px 36px 40px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
  },
  title: {
    margin: '0 0 28px',
    textAlign: 'center',
    fontSize: '28px',
    fontWeight: '700',
    color: '#111827',
  },
  fieldGroup: {
    marginBottom: '18px',
  },
  label: {
    display: 'block',
    marginBottom: '7px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#b83b00',
  },
  input: {
    width: '100%',
    height: '44px',
    padding: '0 14px',
    fontSize: '14px',
    color: '#1f2937',
    backgroundColor: '#ffffff',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  optionsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: '6px',
    marginBottom: '26px',
    fontSize: '14px',
  },
  checkboxLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    color: '#1f2937',
    cursor: 'pointer',
    userSelect: 'none',
  },
  checkbox: {
    width: '15px',
    height: '15px',
    margin: 0,
    cursor: 'pointer',
    accentColor: '#b83b00',
  },
  forgotLink: {
    color: '#b83b00',
    textDecoration: 'none',
    fontWeight: '500',
  },
  submitButton: {
    width: '100%',
    height: '46px',
    backgroundColor: '#b83b00',
    color: '#ffffff',
    border: '1px solid #1f2937',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: '600',
  },
  errorText: {
    margin: '0 0 14px',
    fontSize: '13px',
    color: '#dc2626',
  },
};

export default Login;