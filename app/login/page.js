'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/browser';

const DEMO = [['neha', 'HR Executive'], ['priya', 'Department Manager'], ['rahul', 'Employee'], ['fathima', 'Area Coordinator'], ['sneha', 'Payroll Officer'], ['rajesh', 'Finance Head (checker)'], ['meera', 'HR Head'], ['divya', 'Recruitment'], ['anjali', 'Reception'], ['anil', 'Management'], ['deepak', 'System Administrator'], ['admin', 'Super Admin']];

function Login() {
  const next = useSearchParams().get('next'); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const signIn = async (e, em = email, pw = password) => {
    e?.preventDefault(); setBusy(true); setErr('');
    const { error } = await supabase().auth.signInWithPassword({ email: em.trim(), password: pw });
    if (error) { setErr(error.message === 'Invalid login credentials' ? 'That email and password do not match. Check them and try again.' : error.message); setBusy(false); return; }
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  };
  return (
    <main style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      <section style={{ background: 'var(--navy)', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '48px clamp(24px, 6vw, 80px)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="G-TEC Education" width="220" style={{ marginBottom: 32, borderRadius: 4 }} />
        <h1 style={{ fontSize: 34, lineHeight: 1.15, maxWidth: 420 }}>Leave, attendance, payslips and approvals in one place.</h1>
        <p style={{ opacity: 0.85, maxWidth: 420, fontSize: 16 }}>Sign in with your G-TEC work email.</p>
      </section>
      <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <form onSubmit={signIn} className="stack" aria-label="Sign in">
            <h2 style={{ fontSize: 22 }}>Sign in</h2>
            <div><label className="lbl" htmlFor="email">Work email</label><input id="email" className="input" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div><label className="lbl" htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></div>
            {err && <div className="banner danger" role="alert"><div>{err}</div></div>}
            <button className="btn primary" disabled={busy} style={{ height: 44 }}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          {process.env.NEXT_PUBLIC_DEMO_LOGINS === '1' && (
            <div className="card pad" style={{ marginTop: 24 }}>
              <b>Demo accounts</b><p className="muted" style={{ margin: '4px 0 10px' }}>Sample data only. Choose a role to sign in.</p>
              <div className="row wrap">{DEMO.map(([u, role]) => <button key={u} className="btn sm" disabled={busy} onClick={() => signIn(null, `${u}@gteceducation.com`, 'Gtec@2026')}>{role}</button>)}</div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
