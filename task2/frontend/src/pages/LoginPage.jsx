import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';

export default function LoginPage() {
  const { user, token, role: loggedInRole, login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [accountType, setAccountType] = useState('patient');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const credentials = { email, password };
      if (isRegistering) {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ ...credentials, name }),
        });
      }

      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
      if (result.user.role !== accountType) {
        setError(`This account is registered as a ${result.user.role}. Select ${result.user.role} sign in.`);
        return;
      }
      login(result.user, result.token);
      navigate(result.user.role === 'doctor' ? '/doctor' : '/book');
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (token) {
    return (
      <section className="welcome-back">
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Good to see you,<br /><span>{user.name}</span><b className="heading-period">.</b></h1>
        <p className="heading-copy">Your care is right where you left it.</p>
        <button className="button button-primary" type="button" onClick={() => navigate(loggedInRole === 'doctor' ? '/doctor' : '/my-appointments')}>
          Continue to your space <span aria-hidden="true">→</span>
        </button>
      </section>
    );
  }

  return (
    <section className="login-layout">
      <div className="login-story">
        <p className="eyebrow">A GENTLER KIND OF HEALTHCARE</p>
        <h1>Good care<br />begins with<br /><span>feeling heard.</span></h1>
        <p className="heading-copy">Find the right doctor, at a time that feels right. We’ll make the little things easy, so you can focus on you.</p>
        <div className="login-quote">
          <span className="quote-flower">✳</span>
          <span>Care should feel human.<br /><strong>We’re here to make it so.</strong></span>
        </div>
        <div className="story-orbit" aria-hidden="true">
          <span className="orbit-circle" />
          <span className="orbit-sun" />
          <span className="orbit-leaf" />
          <span className="orbit-cross">✚</span>
        </div>
      </div>

      <form className="login-card" onSubmit={handleSubmit}>
        <span className="form-step">YOUR SPACE <span>— JUST FOR YOU</span></span>
        <h2>{isRegistering ? 'Create your account' : 'Let’s get you in'}</h2>
        <p className="login-card-copy">
          {isRegistering
            ? 'Join MediSlot and make your first appointment.'
            : accountType === 'doctor'
              ? 'Sign in with your provisioned provider account.'
              : 'Sign in with your patient account.'}
        </p>
        {!isRegistering && (
          <div className="account-type" role="group" aria-label="Account type">
            <button
              className={accountType === 'patient' ? 'selected' : ''}
              type="button"
              aria-pressed={accountType === 'patient'}
              onClick={() => { setAccountType('patient'); setError(''); }}
            >
              Patient
            </button>
            <button
              className={accountType === 'doctor' ? 'selected' : ''}
              type="button"
              aria-pressed={accountType === 'doctor'}
              onClick={() => { setAccountType('doctor'); setError(''); }}
            >
              Doctor
            </button>
          </div>
        )}
        {isRegistering && (
          <label>
            <span>Your name</span>
            <input
              type="text"
              placeholder="Your full name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
        )}
        <label>
          <span>Email address</span>
          <input type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            placeholder={isRegistering ? 'At least 8 characters' : 'Enter your password'}
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            minLength={isRegistering ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary submit-button" type="submit" disabled={submitting}>
          {submitting ? (isRegistering ? 'Creating your account…' : 'Signing you in…') : (isRegistering ? 'Create account' : 'Continue with care')}
          <span aria-hidden="true">→</span>
        </button>
        {isRegistering && (
          <p className="auth-switch">
            Already have an account?
            <button
              type="button"
              disabled={submitting}
              onClick={() => { setIsRegistering(false); setError(''); }}
            >
              Sign in
            </button>
          </p>
        )}
        {!isRegistering && accountType === 'patient' && (
          <p className="auth-switch">
            New to MediSlot?
            <button
              type="button"
              disabled={submitting}
              onClick={() => { setIsRegistering(true); setError(''); }}
            >
              Create an account
            </button>
          </p>
        )}
        {!isRegistering && accountType === 'doctor' && (
          <p className="auth-switch">Doctor accounts are provisioned by the clinic.</p>
        )}
        <p className="privacy-note"><span>✦</span> A calmer way to take care of yourself.</p>
      </form>
    </section>
  );
}
