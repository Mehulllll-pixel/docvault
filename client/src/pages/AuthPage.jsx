import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { CheckIcon, FileIcon, LockIcon, ShieldIcon } from '../components/Icons';

// Decorative preview on the left side of the login screen
const PREVIEW = [
  { name: 'Passport.pdf', sub: 'Identity · Securely stored' },
  { name: 'Insurance.pdf', sub: 'Insurance · Securely stored' },
  { name: 'Marksheet.pdf', sub: 'Education · Securely stored' },
];

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && form.password.length < 6) {
      return setError('Password must be at least 6 characters');
    }
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-left">
          <div className="brand"><LockIcon width={22} height={22} /> DocVault</div>
          <h1 className="auth-hero">Everything important, in one secure place.</h1>
          <p className="muted">Your personal space for documents, records and important reminders.</p>

          <div className="preview-card">
            <div className="preview-head"><span>Your documents</span><span className="muted">•••</span></div>
            {PREVIEW.map((p) => (
              <div className="preview-row" key={p.name}>
                <span className="icon-box"><FileIcon /></span>
                <div><strong>{p.name}</strong><span>{p.sub}</span></div>
                <CheckIcon className="ok" />
              </div>
            ))}
            <div className="preview-foot">
              <ShieldIcon />
              <div><strong>Your documents are protected</strong><span>Only you can access your files.</span></div>
            </div>
          </div>

          <p className="auth-tagline">YOUR DOCUMENTS. YOUR CONTROL.</p>
        </aside>

        <main className="auth-right">
          <form className="auth-form" onSubmit={onSubmit}>
            <h2>{isLogin ? 'Welcome back.' : 'Create your account.'}</h2>
            <p className="muted sub">
              {isLogin ? 'Sign in to continue to your DocVault account.' : 'Start keeping your documents in one safe place.'}
            </p>

            {!isLogin && (
              <>
                <label htmlFor="name">Full name</label>
                <input id="name" name="name" placeholder="Your name" value={form.name} onChange={onChange} required />
              </>
            )}

            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" placeholder="you@example.com"
              value={form.email} onChange={onChange} required />

            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password"
              placeholder={isLogin ? 'Enter password' : 'At least 6 characters'}
              value={form.password} onChange={onChange} required />

            {error && <div className="error">{error}</div>}

            <button className="btn dark block" disabled={busy}>
              {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
            </button>

            <p className="switch">
              {isLogin ? 'New to DocVault? ' : 'Already have an account? '}
              <button type="button" className="link"
                onClick={() => { setMode(isLogin ? 'register' : 'login'); setError(''); }}>
                {isLogin ? 'Create account' : 'Sign in'}
              </button>
            </p>
          </form>
        </main>
      </div>
    </div>
  );
}