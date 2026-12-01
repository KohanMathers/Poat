import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Logo } from '../ui/Logo';

export function AuthPage() {
  const allowSignup = useSession((s) => s.allowSignup);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } = mode === 'login' ? await api.login(email, password) : await api.signup(name, email, password);
      useSession.setState({ user });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const signup = mode === 'signup';

  return (
    <div className="auth">
      <div className="auth__form-side">
        <Logo size={34} />
        <form className="auth__form" onSubmit={submit}>
          <h1>{signup ? 'Create your account' : 'Log in'}</h1>
          <p className="muted">{signup ? 'Your designs are stored on this server.' : 'Welcome back. Pick up where you left off.'}</p>

          {signup && (
            <label className="input-label">
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
          )}
          <label className="input-label">
            Email
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
          </label>
          <label className="input-label">
            Password
            <input
              type="password"
              required
              minLength={signup ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={signup ? 'new-password' : 'current-password'}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn--primary btn--block btn--lg" disabled={busy}>
            {signup ? 'Create account' : 'Log in'}
          </button>

          {allowSignup && (
            <p className="auth__switch">
              {signup ? 'Already have an account?' : 'New here?'}{' '}
              <button type="button" className="link" onClick={() => (setMode(signup ? 'login' : 'signup'), setError(''))}>
                {signup ? 'Log in' : 'Create an account'}
              </button>
            </p>
          )}
        </form>
      </div>
      <div className="auth__art" aria-hidden>
        <div className="auth-art">
          <div className="auth-art__card auth-art__card--a">
            <span className="auth-art__kicker">SPRING MARKET</span>
            <span className="auth-art__big">Fresh
              <br />
              finds</span>
            <span className="auth-art__circle" />
          </div>
          <div className="auth-art__card auth-art__card--b">
            <span className="auth-art__title">Q3 review</span>
            <span className="auth-art__bars">
              <i style={{ height: '40%' }} />
              <i style={{ height: '65%' }} />
              <i style={{ height: '52%' }} />
              <i style={{ height: '88%' }} />
            </span>
          </div>
          <div className="auth-art__card auth-art__card--c">
            <span className="auth-art__script">you’re invited</span>
          </div>
        </div>
      </div>
    </div>
  );
}
