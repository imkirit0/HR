'use client';
// Candidate onboarding portal (FR-20): mobile first, link-token access, offer response, consent,
// details with save-and-resume, camera upload for documents, and the joining checklist.
import { use, useEffect, useState } from 'react';

const title = k => String(k).replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const fdate = s => (s ? new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const FIELDS = [['dob', 'Date of birth', 'date'], ['gender', 'Gender', ['female', 'male', 'other']], ['marital', 'Marital status', ['single', 'married', 'other']], ['private_address', 'Home address'], ['emergency_contact', 'Emergency contact name'], ['emergency_phone', 'Emergency contact phone', 'tel'], ['pan', 'PAN'], ['aadhaar_ref', 'Aadhaar (last 4 digits)'], ['uan', 'UAN, if you have one'], ['bank_name', 'Bank name'], ['bank_account', 'Bank account number'], ['ifsc', 'IFSC']];

export default function Portal({ params }) {
  const { token } = use(params); const [d, setD] = useState(null); const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(''); const [mode, setMode] = useState(null); const [consent, setConsent] = useState(false); const [form, setForm] = useState({}); const [cat, setCat] = useState('identity');
  const call = async (body) => { setBusy(true); setErr('');
    try { const r = await fetch(`/api/portal/${token}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); const j = await r.json(); if (!r.ok) throw new Error(j.error); setD(j); if (j.onboarding) setForm(f => ({ ...j.onboarding.details, ...f })); setBusy(false); return true; }
    catch (e) { setErr(e.message); setBusy(false); return false; } };
  useEffect(() => { call(); }, []); // eslint-disable-line
  const uploadDoc = async e => { const file = e.target.files[0]; if (!file) return; setBusy(true); setErr('');
    try { const fd = new FormData(); fd.append('file', file); const r = await fetch(`/api/portal/${token}/upload`, { method: 'POST', body: fd }); const j = await r.json(); if (!r.ok) throw new Error(j.error); if (await call({ action: 'document', category: cat, name: `${title(cat)} proof`, file: j.id })) setMsg('Document uploaded. HR will verify it.'); }
    catch (ex) { setErr(ex.message); setBusy(false); } e.target.value = ''; };
  const ob = d?.onboarding; const done = ob ? [!!ob && d.offer.state === 'accepted', Object.keys(ob.details).length >= 6, ob.required.every(c => ob.documents.some(x => x.category === c))] : [];
  const pct = ob ? Math.round((done.filter(Boolean).length / 3) * 100) : 0;
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header style={{ background: 'var(--navy)', color: '#fff', padding: '20px 16px' }}><div style={{ maxWidth: 720, margin: '0 auto' }}><div style={{ opacity: 0.8 }}>G-TEC Education</div><h1 style={{ fontSize: 24 }}>{d ? `Welcome, ${d.name.split(' ')[0]}` : 'Joining portal'}</h1></div></header>
      <main style={{ maxWidth: 720, margin: '0 auto', padding: 16 }} className="stack gap16">
        {err && <div className="banner danger" role="alert"><div>{err}</div></div>}
        {msg && <div className="banner success" role="status"><div>{msg}</div></div>}
        {!d && !err && <div className="card pad"><div className="skeleton" style={{ height: 120 }} /></div>}
        {d && <>
          {ob && <div className="card pad"><div className="row"><b className="grow">Your joining progress</b><span className="num">{pct}%</span></div><div className="meter" style={{ marginTop: 8 }}><i style={{ width: `${pct}%`, background: 'var(--success)' }} /></div>
            <div className="row wrap" style={{ marginTop: 10 }}>{['Offer accepted', 'Your details', 'Documents'].map((s, i) => <span key={s} className={`chip ${done[i] ? 'success' : ''}`}>{done[i] ? '✓ ' : ''}{s}</span>)}</div><p className="muted" style={{ marginBottom: 0 }}>Joining date: {fdate(ob.joining)}. Your progress is saved; you can come back to this link any time.</p></div>}

          <section className="card" aria-label="Offer"><div className="pad row"><h2 style={{ fontSize: 18 }} className="grow">Offer {d.offer.number}</h2><span className={`chip ${{ accepted: 'success', sent: 'info', declined: 'danger', change_requested: 'warning' }[d.offer.state] || ''}`}>{title(d.offer.state === 'sent' ? 'Waiting for your response' : d.offer.state)}</span></div>
            <div className="letter" style={{ borderTop: '1px solid var(--border)', padding: 20 }}>{d.offer.body}</div>
            {d.offer.state === 'sent' && <div className="pad stack" style={{ borderTop: '1px solid var(--border)' }}>
              <p className="muted" style={{ margin: 0 }}>This offer is valid until {fdate(d.offer.expiry)}.</p>
              {d.notice && <div className="card pad" style={{ background: 'var(--bg)' }}><b>{d.notice.name}</b><p style={{ margin: '6px 0' }}>{d.notice.body}</p><label className="row" style={{ alignItems: 'flex-start' }}><input type="checkbox" className="check" checked={consent} onChange={e => setConsent(e.target.checked)} /><span>I have read this notice and agree to G-TEC processing my data for joining, including verification of my documents and background.</span></label></div>}
              {mode ? <><label className="lbl" htmlFor="note">{mode === 'decline' ? 'Reason for declining' : 'What would you like changed?'}</label><textarea id="note" className="input" value={note} onChange={e => setNote(e.target.value)} /><div className="row"><button className="btn" onClick={() => setMode(null)}>Back</button><button className={`btn ${mode === 'decline' ? 'danger' : 'primary'}`} disabled={busy} onClick={() => call({ action: mode, note }).then(ok => ok && setMsg(mode === 'decline' ? 'Your response has been sent.' : 'Your request has been sent to the recruiter.'))}>{mode === 'decline' ? 'Decline offer' : 'Send request'}</button></div></>
                : <div className="row wrap"><button className="btn success" style={{ flex: 1, minHeight: 48 }} disabled={busy || (d.notice && !consent)} onClick={() => call({ action: 'accept', consent: true }).then(ok => ok && setMsg('Offer accepted. Please complete your details and documents below.'))}>Accept offer</button><button className="btn" onClick={() => setMode('change')}>Request a change</button><button className="btn danger" onClick={() => setMode('decline')}>Decline</button></div>}
            </div>}</section>

          {ob && <>
            <section className="card pad stack" aria-label="Your details"><h2 style={{ fontSize: 18 }}>Your details</h2><p className="muted" style={{ margin: 0 }}>These go straight into your employee record after HR verifies them, so you will not be asked again.</p>
              {FIELDS.map(([k, l, t]) => <div key={k}><label className="lbl" htmlFor={k}>{l}</label>{Array.isArray(t) ? <select id={k} className="select" value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })}><option value=""></option>{t.map(o => <option key={o} value={o}>{title(o)}</option>)}</select> : <input id={k} className="input" type={t || 'text'} value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} />}</div>)}
              <button className="btn primary" style={{ minHeight: 48 }} disabled={busy || ob.stage === 'verified' || ob.stage === 'joined'} onClick={() => call({ action: 'details', details: form }).then(ok => ok && setMsg('Details saved.'))}>{ob.stage === 'verified' || ob.stage === 'joined' ? 'Verified by HR' : 'Save details'}</button></section>

            <section className="card pad stack" aria-label="Documents"><h2 style={{ fontSize: 18 }}>Documents</h2>
              {ob.required.map(c => { const docs = ob.documents.filter(x => x.category === c); const last = docs.at(-1); return <div key={c} className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--border)' }}><span className="grow"><b>{title(c)} proof</b><div className="muted">{last ? `Version ${last.version}` : 'Not uploaded yet'}</div></span>{last ? <span className={`chip ${{ verified: 'success', rejected: 'danger', pending: 'warning' }[last.status]}`}>{last.status === 'rejected' ? 'Rejected, upload again' : title(last.status)}</span> : <span className="chip">Required</span>}</div>; })}
              {ob.documents.filter(x => !ob.required.includes(x.category)).map(x => <div key={x.id} className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--border)' }}><span className="grow">{x.name}</span><span className="chip">{title(x.status)}</span></div>)}
              <div className="row wrap"><select className="select" style={{ flex: 1, minWidth: 160 }} aria-label="Document type" value={cat} onChange={e => setCat(e.target.value)}>{['identity', 'address', 'education', 'experience', 'other'].map(c => <option key={c} value={c}>{title(c)} proof</option>)}</select>
                <label className="btn primary" style={{ minHeight: 48 }}>{busy ? 'Uploading…' : 'Take photo or choose file'}<input type="file" accept="image/*,application/pdf" capture="environment" className="sr" onChange={uploadDoc} disabled={busy} /></label></div></section>

            {ob.tasks.length > 0 && <section className="card pad" aria-label="Joining checklist"><h2 style={{ fontSize: 18, marginBottom: 8 }}>Joining checklist</h2>{ob.tasks.map((t, i) => <div key={i} className="row" style={{ padding: '6px 0' }}><span className={`chip ${t.done ? 'success' : t.due < new Date().toISOString().slice(0, 10) ? 'danger' : ''}`}>{t.done ? 'Done' : fdate(t.due)}</span>{t.summary}</div>)}</section>}
          </>}
        </>}
      </main>
    </div>
  );
}
