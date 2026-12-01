import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api';
import { Alert, AuthCard, Button, CheckboxField, FormField } from '../components/ui';
import '../components/ui/ui.css';

const MIN_PASSWORD_LENGTH = 6;

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    id: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    // clear the error of the field the user is editing
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  const validate = () => {
    const errors = {};

    if (!form.id.trim()) errors.id = 'Student ID is required.';
    if (!form.name.trim()) errors.name = 'Full name is required.';
    if (!form.email.trim()) errors.email = 'Email is required.';
    if (form.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await register(
        form.id.trim(),
        form.name.trim(),
        form.email,
        form.password,
        rememberMe
      );
      navigate('/profile');
    } catch (registerError) {
      setError(registerError.message || 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Register">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="id"
          name="id"
          label="Student ID"
          type="text"
          value={form.id}
          onChange={handleChange}
          placeholder="2024001"
          autoComplete="username"
          error={fieldErrors.id}
          required
        />
        <FormField
          id="name"
          name="name"
          label="Full Name"
          type="text"
          value={form.name}
          onChange={handleChange}
          placeholder="John Doe"
          autoComplete="name"
          error={fieldErrors.name}
          required
        />
        <FormField
          id="email"
          name="email"
          label="Email Address"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="example@domain.com"
          autoComplete="email"
          error={fieldErrors.email}
          required
        />
        <FormField
          id="password"
          name="password"
          label="Password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="•••••••••"
          autoComplete="new-password"
          error={fieldErrors.password}
          required
        />
        <FormField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm Password"
          type="password"
          value={form.confirmPassword}
          onChange={handleChange}
          placeholder="•••••••••"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          required
        />

        <div className="form-options">
          <CheckboxField
            id="rememberMe"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
          >
            Remember me
          </CheckboxField>
        </div>

        <Alert>{error}</Alert>
        <Button type="submit" loading={loading} loadingText="Creating Account…">
          Create Account
        </Button>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link className="auth-link" to="/login">Sign in</Link>
        </p>
      </form>
    </AuthCard>
  );
}

export default Register;
