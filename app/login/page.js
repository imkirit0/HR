'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/browser';

const DEMO = [
  ['neha', 'Neha', 'HR Executive'],
  ['priya', 'Priya', 'Department Manager'],
  ['rahul', 'Rahul', 'Employee / Faculty'],
  ['fathima', 'Fathima', 'Area Coordinator'],
  ['sneha', 'Sneha', 'Payroll Officer'],
  ['rajesh', 'Rajesh', 'Finance Head (checker)'],
  ['meera', 'Meera', 'HR Head'],
  ['divya', 'Divya', 'Recruitment'],
  ['anjali', 'Anjali', 'Reception / Security'],
  ['anil', 'Anil', 'Management'],
  ['deepak', 'Deepak', 'System Admin'],
  ['admin', 'Admin', 'Super Admin'],
];

function Login() {
  const next = useSearchParams().get('next');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const hasDemo = process.env.NEXT_PUBLIC_DEMO_LOGINS === '1';

  const signIn = async (e, em = email, pw = password) => {
    e?.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await supabase().auth.signInWithPassword({ email: em.trim(), password: pw });
    if (error) {
      setErr(error.message === 'Invalid login credentials' ? 'That email and password do not match. Check them and try again.' : error.message);
      setBusy(false);
      return;
    }
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  };

  return (
    <main className="login-stage-wrap">
      <div className="login-split-frame">
        {/* Left frosted-glass sapphire hero card */}
        <section className="login-glass-hero" aria-label="G-TEC HRMS overview">
          <div className="login-orb login-orb-1" aria-hidden="true" />
          <div className="login-orb login-orb-2" aria-hidden="true" />
          <div className="login-arc login-arc-1" aria-hidden="true" />
          <div className="login-arc login-arc-2" aria-hidden="true" />

          <div className="login-brand" style={{ position: 'relative', zIndex: 2 }}>
            <span className="login-brand-mark" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png?v=2" alt="" width="34" height="36" style={{ objectFit: 'contain', display: 'block' }} />
            </span>
            <span>G-TEC HRMS</span>
          </div>

          <div className="login-glass-copy">
            <h1>One governed workspace, every day</h1>
            <p>Your attendance, leave, and payroll unified in one place.</p>
            <p>Role-governed access protects your private and salary records.</p>
            <p>Offline-resilient check-ins sync automatically across all centres.</p>

            <div className="login-trust-pill">
              <div className="login-avatar-stack" aria-hidden="true">
                <span style={{ background: '#004282' }}>AK</span>
                <span style={{ background: '#1A6EE8' }}>MN</span>
                <span style={{ background: '#0F766E' }}>NJ</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="b" style={{ fontSize: 13, color: '#0F172A' }}>All G-TEC centres connected</div>
                <div style={{ fontSize: 11.5, color: '#475569' }}>Attendance, approvals, recruitment, payroll &amp; ESS</div>
              </div>
            </div>
          </div>
        </section>

        {/* Right clean sign-in pane */}
        <section className="login-form-side">
          <div className="login-form-box">
            <div className="login-head-center">
              <span className="login-mini-mark" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png?v=2" alt="" width="44" height="46" style={{ objectFit: 'contain', display: 'block' }} />
              </span>
              <h2>Welcome to G-TEC HRMS</h2>
              <p>Sign in with your work account to continue</p>
            </div>

            {hasDemo && (
              <>
                <div className="stack gap8" style={{ marginBottom: 14 }}>
                  <button
                    type="button"
                    className="login-soft-btn"
                    disabled={busy}
                    onClick={() => signIn(null, 'neha@gteceducation.com', 'Gtec@2026')}
                  >
                    <span className="login-demo-dot" style={{ background: '#004282' }} aria-hidden="true" />
                    <span>Continue as Neha (HR Executive)</span>
                  </button>
                  <button
                    type="button"
                    className="login-soft-btn"
                    disabled={busy}
                    onClick={() => setShowDemo(v => !v)}
                    aria-expanded={showDemo}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--navy)' }}>
                      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
                    </svg>
                    <span>{showDemo ? 'Hide demo roles' : 'Choose from 12 demo personas'}</span>
                  </button>
                </div>

                {showDemo && (
                  <div className="login-demo-drawer" style={{ marginBottom: 14 }}>
                    <div className="login-demo-grid">
                      {DEMO.map(([u, name, role]) => (
                        <button
                          key={u}
                          type="button"
                          className="login-demo-btn"
                          disabled={busy}
                          onClick={() => signIn(null, `${u}@gteceducation.com`, 'Gtec@2026')}
                        >
                          <b>{name}</b>
                          <span>{role}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="login-or" role="separator"><span>Or</span></div>
              </>
            )}

            <form onSubmit={signIn} className="stack" style={{ gap: 12 }} aria-label="Sign in">
              <div>
                <label className="login-lbl" htmlFor="email">Email</label>
                <input
                  id="email"
                  className="login-input"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your work email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="login-lbl" htmlFor="password">Password</label>
                <div className="login-input-wrap">
                  <input
                    id="password"
                    className="login-input"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    style={{ paddingRight: 38 }}
                  />
                  <button
                    type="button"
                    className="login-pw-eye"
                    onClick={() => setShowPw(v => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {showPw
                        ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c6 0 10 7 10 7a16.8 16.8 0 0 1-3.2 4.3" /><path d="M6.6 6.6A16.5 16.5 0 0 0 2 12s4 7 10 7c1.8 0 3.4-.5 4.8-1.2" /></>
                        : <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>}
                    </svg>
                  </button>
                </div>
              </div>

              {err && <div className="banner danger" role="alert" style={{ padding: '9px 12px', fontSize: 13 }}>{err}</div>}

              <button className="login-dark-btn" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="login-footnote">
              We only ask for your assigned credentials — access is governed by your role.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function Page() {
  return <Suspense><Login /></Suspense>;
}
