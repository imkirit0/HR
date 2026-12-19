'use client';
// Candidate onboarding portal (FR-20): mobile first, link-token access, offer response, consent,
// details with save-and-resume, camera upload for documents, and the joining checklist.
import { use, useEffect, useState } from 'react';
import { Select } from '@/components/core';

const title = k => String(k).replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const fdate = s => (s ? new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const FIELDS = [
  ['dob', 'Date of birth', 'date'],
  ['gender', 'Gender', ['female', 'male', 'other']],
  ['marital', 'Marital status', ['single', 'married', 'other']],
  ['private_address', 'Home address'],
  ['emergency_contact', 'Emergency contact name'],
  ['emergency_phone', 'Emergency contact phone', 'tel'],
  ['pan', 'PAN'],
  ['aadhaar_ref', 'Aadhaar (last 4 digits)'],
  ['uan', 'UAN, if you have one'],
  ['bank_name', 'Bank name'],
  ['bank_account', 'Bank account number'],
  ['ifsc', 'IFSC'],
];

export default function Portal({ params }) {
  const { token } = use(params);
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [mode, setMode] = useState(null);
  const [consent, setConsent] = useState(false);
  const [form, setForm] = useState({});
  const [cat, setCat] = useState('identity');

  const call = async body => {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch(`/api/portal/${token}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setD(j);
      if (j.onboarding) setForm(f => ({ ...j.onboarding.details, ...f }));
      setBusy(false);
      return true;
    } catch (e) {
      setErr(e.message);
      setBusy(false);
      return false;
    }
  };

  useEffect(() => { call(); }, []); // eslint-disable-line

  const uploadDoc = async e => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch(`/api/portal/${token}/upload`, { method: 'POST', body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (await call({ action: 'document', category: cat, name: `${title(cat)} proof`, file: j.id })) setMsg('Document uploaded. HR will verify it.');
    } catch (ex) {
      setErr(ex.message);
      setBusy(false);
    }
    e.target.value = '';
  };

  const ob = d?.onboarding;
  const done = ob ? [!!ob && d.offer.state === 'accepted', Object.keys(ob.details).length >= 6, ob.required.every(c => ob.documents.some(x => x.category === c))] : [];
  const pct = ob ? Math.round((done.filter(Boolean).length / 3) * 100) : 0;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="portal-head">
        <div style={{ maxWidth: 780, margin: '0 auto' }} className="row gap16">
          <span className="brand-logo" style={{ height: 36, padding: '4px 10px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="G-TEC Education" style={{ height: 26 }} />
          </span>
          <div>
            <div style={{ opacity: 0.78, fontSize: 13 }}>Candidate joining portal</div>
            <h1>{d ? `Welcome, ${d.name.split(' ')[0]}` : 'Joining portal'}</h1>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 780, margin: '0 auto', padding: '20px 16px 48px' }} className="stack gap16">
        {err && <div className="banner danger" role="alert"><div>{err}</div></div>}
        {msg && <div className="banner success" role="status"><div>{msg}</div></div>}
        {!d && !err && <div className="card pad"><div className="skeleton" style={{ height: 140 }} /></div>}

        {d && (
          <>
            {ob && (
              <div className="card pad24 stack">
                <div className="row">
                  <b className="grow" style={{ fontSize: 16 }}>Your joining progress</b>
                  <span className="num b" style={{ fontSize: 18, color: 'var(--navy)' }}>{pct}%</span>
                </div>
                <div className="meter"><i style={{ width: `${pct}%`, background: 'var(--success)' }} /></div>
                <div className="row wrap">
                  {['Offer accepted', 'Your details', 'Documents'].map((s, i) => (
                    <span key={s} className={`chip ${done[i] ? 'success' : ''}`}>{done[i] ? '✓ ' : ''}{s}</span>
                  ))}
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Joining date: <b>{fdate(ob.joining)}</b>. Your progress is saved automatically; you can return to this link any time.
                </p>
              </div>
            )}

            <section className="card" aria-label="Offer">
              <div className="pad row">
                <h2 style={{ fontSize: 18 }} className="grow">Offer {d.offer.number}</h2>
                <span className={`chip ${{ accepted: 'success', sent: 'info', declined: 'danger', change_requested: 'warning' }[d.offer.state] || ''}`}>
                  {title(d.offer.state === 'sent' ? 'Waiting for your response' : d.offer.state)}
                </span>
              </div>
              <div className="letter" style={{ borderTop: '1px solid var(--border)' }}>{d.offer.body}</div>
              {d.offer.state === 'sent' && (
                <div className="pad24 stack" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface-2)' }}>
                  <p className="muted" style={{ margin: 0 }}>This offer is valid until {fdate(d.offer.expiry)}.</p>
                  {d.notice && (
                    <div className="card pad">
                      <b>{d.notice.name}</b>
                      <p style={{ margin: '6px 0 10px' }}>{d.notice.body}</p>
                      <label className="row" style={{ alignItems: 'flex-start' }}>
                        <input type="checkbox" className="check" checked={consent} onChange={e => setConsent(e.target.checked)} />
                        <span>I have read this notice and agree to G-TEC processing my data for joining, including verification of my documents and background.</span>
                      </label>
                    </div>
                  )}
                  {mode ? (
                    <>
                      <label className="lbl" htmlFor="note">{mode === 'decline' ? 'Reason for declining' : 'What would you like changed?'}</label>
                      <textarea id="note" className="input" value={note} onChange={e => setNote(e.target.value)} />
                      <div className="row">
                        <button className="btn" onClick={() => setMode(null)}>Back</button>
                        <button
                          className={`btn ${mode === 'decline' ? 'danger' : 'primary'}`}
                          disabled={busy}
                          onClick={() => call({ action: mode, note }).then(ok => ok && setMsg(mode === 'decline' ? 'Your response has been sent.' : 'Your request has been sent to the recruiter.'))}
                        >
                          {mode === 'decline' ? 'Decline offer' : 'Send request'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="row wrap">
                      <button
                        className="btn success lg"
                        style={{ flex: 1 }}
                        disabled={busy || (d.notice && !consent)}
                        onClick={() => call({ action: 'accept', consent: true }).then(ok => ok && setMsg('Offer accepted. Please complete your details and documents below.'))}
                      >
                        Accept offer
                      </button>
                      <button className="btn lg" onClick={() => setMode('change')}>Request a change</button>
                      <button className="btn danger lg" onClick={() => setMode('decline')}>Decline</button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {ob && (
              <>
                <section className="card pad24 stack" aria-label="Your details">
                  <div>
                    <h2 style={{ fontSize: 18, marginBottom: 4 }}>Your details</h2>
                    <p className="muted" style={{ margin: 0 }}>These go straight into your employee record after HR verifies them, so you will not be asked again.</p>
                  </div>
                  <div className="fgrid" style={{ padding: 0 }}>
                    {FIELDS.map(([k, l, t]) => (
                      <div key={k} className={`frow ${k === 'private_address' ? 'wide' : ''}`}>
                        <label htmlFor={k}>{l}</label>
                        {Array.isArray(t) ? (
                          <Select id={k} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })}>
                            <option value="" />
                            {t.map(o => <option key={o} value={o}>{title(o)}</option>)}
                          </Select>
                        ) : (
                          <input id={k} className="input" type={t || 'text'} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    className="btn primary lg"
                    disabled={busy || ob.stage === 'verified' || ob.stage === 'joined'}
                    onClick={() => call({ action: 'details', details: form }).then(ok => ok && setMsg('Details saved.'))}
                  >
                    {ob.stage === 'verified' || ob.stage === 'joined' ? 'Verified by HR' : 'Save details'}
                  </button>
                </section>

                <section className="card pad24 stack" aria-label="Documents">
                  <h2 style={{ fontSize: 18 }}>Documents</h2>
                  <div>
                    {ob.required.map(c => {
                      const docs = ob.documents.filter(x => x.category === c);
                      const last = docs.at(-1);
                      return (
                        <div key={c} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                          <span className="grow">
                            <b>{title(c)} proof</b>
                            <div className="muted" style={{ fontSize: 12.5 }}>{last ? `Version ${last.version}` : 'Not uploaded yet'}</div>
                          </span>
                          {last ? (
                            <span className={`chip ${{ verified: 'success', rejected: 'danger', pending: 'warning' }[last.status]}`}>
                              {last.status === 'rejected' ? 'Rejected, upload again' : title(last.status)}
                            </span>
                          ) : (
                            <span className="chip">Required</span>
                          )}
                        </div>
                      );
                    })}
                    {ob.documents.filter(x => !ob.required.includes(x.category)).map(x => (
                      <div key={x.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                        <span className="grow">{x.name}</span>
                        <span className="chip">{title(x.status)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="row wrap" style={{ paddingTop: 6 }}>
                    <Select style={{ flex: 1, minWidth: 160 }} aria-label="Document type" value={cat} onChange={e => setCat(e.target.value)}>
                      {['identity', 'address', 'education', 'experience', 'other'].map(c => <option key={c} value={c}>{title(c)} proof</option>)}
                    </Select>
                    <label className="btn primary lg">
                      {busy ? 'Uploading…' : 'Take photo or choose file'}
                      <input type="file" accept="image/*,application/pdf" capture="environment" className="sr" onChange={uploadDoc} disabled={busy} />
                    </label>
                  </div>
                </section>

                {ob.tasks.length > 0 && (
                  <section className="card pad24" aria-label="Joining checklist">
                    <h2 style={{ fontSize: 18, marginBottom: 10 }}>Joining checklist</h2>
                    {ob.tasks.map((t, i) => (
                      <div key={i} className="row" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--border)' : 0 }}>
                        <span className={`chip ${t.done ? 'success' : t.due < new Date().toISOString().slice(0, 10) ? 'danger' : ''}`}>
                          {t.done ? 'Done' : fdate(t.due)}
                        </span>
                        <span>{t.summary}</span>
                      </div>
                    ))}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
