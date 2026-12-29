import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { AlertCircleIcon, CheckIcon, EyeIcon, EyeOffIcon } from '../components/ui/Icons';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/events', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const hasMinLength = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);

  const validate = () => {
    const nextErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      showSuccess('Account created successfully.');
      navigate('/events', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Get instant access to event discovery and real-time seat booking."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#0A0A0A] underline underline-offset-4 hover:text-neutral-700">
            Sign in
          </Link>
        </>
      }
    >
      {error && (
        <div
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-3 text-[13px] text-rose-700"
          role="alert"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
            }}
            placeholder="Rayan Ahmad"
            className={`input-field ${fieldErrors.name ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
            aria-invalid={Boolean(fieldErrors.name)}
            required
          />
          {fieldErrors.name && (
            <p className="mt-1.5 text-xs text-rose-600">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
            Email address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder="rayanahmad@company.com"
            className={`input-field ${fieldErrors.email ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
            aria-invalid={Boolean(fieldErrors.email)}
            required
          />
          {fieldErrors.email && (
            <p className="mt-1.5 text-xs text-rose-600">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
              placeholder="Minimum 8 characters"
              className={`input-field pr-10 ${fieldErrors.password ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15' : ''}`}
              aria-invalid={Boolean(fieldErrors.password)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 transition hover:text-neutral-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs text-rose-600">{fieldErrors.password}</p>
          )}

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1 transition-colors ${
                hasMinLength ? 'text-emerald-700' : 'text-neutral-400'
              }`}
            >
              <CheckIcon className="h-3 w-3" />
              At least 8 characters
            </span>
            <span
              className={`inline-flex items-center gap-1 transition-colors ${
                hasLetterAndNumber ? 'text-emerald-700' : 'text-neutral-400'
              }`}
            >
              <CheckIcon className="h-3 w-3" />
              Recommended: letters &amp; numbers
            </span>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-2.5">
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
