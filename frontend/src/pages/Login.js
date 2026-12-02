import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login } from '../api';
import { Alert, AuthCard, Button, CheckboxField, FormField } from '../components/ui';
import '../components/ui/ui.css';

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const fromPath = location.state?.from?.pathname;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      const loggedInUser = await login(email, password, rememberMe);
      const role = loggedInUser?.role || 'student';

      if (fromPath && fromPath !== '/login' && fromPath !== '/register') {
        navigate(fromPath, { replace: true });
      } else if (role === 'admin') {
        navigate('/admin');
      } else if (role === 'organizer') {
        navigate('/organizer');
      } else {
        navigate('/profile');
      }
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (event) => {
    event.preventDefault();
    setError('');
    setNotice('Password reset is not available yet.');
  };

  return (
    <AuthCard title="Login">
      <form onSubmit={handleSubmit}>
        <FormField
          id="email"
          label="Email Address"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="example@domain.com"
          autoComplete="email"
          required
        />
        <FormField
          id="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="•••••••••"
          autoComplete="current-password"
          minLength={6}
          required
        />
        <div className="password-toggle">
          <CheckboxField
            id="showPassword"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
          >
            Show password
          </CheckboxField>
        </div>

        <div className="form-options">
          <CheckboxField
            id="rememberMe"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
          >
            Remember me
          </CheckboxField>
          <a className="auth-link" href="#forgot-password" onClick={handleForgotPassword}>
            Forgot password?
          </a>
        </div>

        <Alert>{error}</Alert>
        <Alert variant="info">{notice}</Alert>
        <Button type="submit" loading={loading} loadingText="Signing In…">
          Sign In
        </Button>
        <Link className="button button--secondary" to="/register">
          Create Account
        </Link>
      </form>
    </AuthCard>
  );
}

export default Login;