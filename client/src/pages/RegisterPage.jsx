import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { postJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (token) return <Navigate to="/" replace />;

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      const email = form.email.trim();
      await postJson('/auth/register', { name: form.name.trim(), email, password: form.password });
      // The register endpoint returns the new user but no token, so log in right away.
      const data = await postJson('/auth/login', { email, password: form.password });
      login(data.access_token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.status === 409 ? 'That email is already registered. Try logging in.' : err.message);
      setSubmitting(false);
    }
  };

  return (
    <section className="form-card">
      <h1>Create an account</h1>

      <form onSubmit={handleSubmit} noValidate>
        <label>
          Name
          <input type="text" name="name" value={form.name} onChange={handleChange} autoComplete="name" required />
        </label>
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" required />
        </label>
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" minLength={8} required />
          <small>At least 8 characters.</small>
        </label>
        <label>
          Confirm password
          <input type="password" name="confirm" value={form.confirm} onChange={handleChange} autoComplete="new-password" required />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn-solid wide"
          disabled={submitting || !form.name || !form.email || !form.password || !form.confirm}
        >
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
      </form>

      <p className="hint">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}