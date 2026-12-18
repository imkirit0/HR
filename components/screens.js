'use client';
// Custom screens from the PRD mockups: ESS home (Fig 8), Time Off (Fig 3), Approvals inbox (Fig 4),
// Entry/Exit day view (Fig 5) and kiosk. Payroll, settings and the rest live in screens2.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { api, x, useLoad, useApp, useNav, Icon, Avatar, Chip, StateChip, Skeleton, Empty, ErrorBanner, Dialog, Input, FileInput, downloadCsv, fdate, fdt, inr, title, tone, today, addDays, pad, period } from './core';
import { MonthGrid } from './views';
import { SCREENS2 } from './screens2';

const isHR = me => ['su', 'hh', 'ho'].some(r => me.roles.includes(r));
const hm = m => `${Math.floor(m / 60)}h ${pad(Math.round(m % 60))}m`;
const localNow = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
export const Panel = ({ title: t, children, action }) => <div className="card pad"><div className="row" style={{ marginBottom: 10 }}><h3 className="grow" style={{ fontSize: 15 }}>{t}</h3>{action}</div>{children}</div>;
export const Head = ({ title: t, children }) => <div className="cpanel"><h1 className="crumbs">{t}</h1>{children}</div>;

// ============================== ESS and manager home (FR-07.6, FR-07.8) ==============================
function CheckIn({ day, reload }) {
  const { toast } = useApp(); const [busy, setBusy] = useState(false); const [clock, setClock] = useState(day.time);
  useEffect(() => { const t = setInterval(() => setClock(new Date().toTimeString().slice(0, 5)), 20000); return () => clearInterval(t); }, []);
  const go = async () => { setBusy(true);
    const send = async pos => { try { const r = await x('punch', pos || {}, { queue: { at: localNow() } }); toast(r.queued ? 'No connection. Saved on this device and will sync with the original time.' : `Checked ${r.point === 'in' ? 'in' : 'out'} at ${r.time}`); reload(); } catch (e) { toast(e.message, { error: true }); } setBusy(false); };
    if (day.geofence && navigator.geolocation) navigator.geolocation.getCurrentPosition(p => send({ lat: p.coords.latitude, lng: p.coords.longitude }), () => { toast('Location access is needed to check in at this site. Allow it in your browser and try again.', { error: true }); setBusy(false); }, { timeout: 8000 });
    else send(); };
  return <div className="card pad center"><div className="muted">{fdate(day.date, true)}{day.shift ? `, ${day.shift}` : ''}</div><div className="num" style={{ font: '700 44px var(--font-head)' }} aria-live="off">{clock}</div>
    <button className={`checkbtn ${day.open ? 'out' : ''}`} disabled={busy} onClick={go}><span>{day.open ? 'Check out' : 'Check in'}<small>{day.open ? `In since ${day.open}` : day.minutes ? `${hm(day.minutes)} so far today` : 'Not checked in yet'}</small></span></button>
    <div className="muted row" style={{ justifyContent: 'center' }}><Icon name="pin" size={14} />{day.geofence ? `Check-in works inside the ${day.location} geofence` : day.location || 'Any location'}</div></div>;
}
export function EssHome() {
  const { me, toast } = useApp(); const { data, reload, error } = useLoad(() => x('ess'), []);
  if (error) return <ErrorBanner error={error} retry={reload} />; if (!data) return <div className="card"><Skeleton rows={4} /></div>; if (data.none) return null;
  const ack = n => x('acknowledge', { model: n.model, id: n.id }).then(() => { toast('Acknowledged'); reload(); }).catch(e => toast(e.message, { error: true }));
  return <section aria-label="My day"><h1 style={{ fontSize: 22, marginBottom: 12 }}>Hi, {data.name}</h1>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16, alignItems: 'start' }}>
      <CheckIn day={data.day} reload={reload} />
      <div className="stack">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {data.balances.slice(0, 3).map(b => <Link key={b.type} href="/a/timeoff/mine" className="card kpi"><small>{b.name}</small><b className="num" style={{ color: b.color }}>{b.unlimited ? b.taken : b.remaining} <span style={{ fontSize: 15 }}>days</span></b></Link>)}
          <Link href={data.payslip ? `/payslip/${data.payslip.id}` : '/a/payroll/payslips'} className="card kpi"><small>{data.payslip ? `${period(data.payslip.period)} payslip` : 'Payslip'}</small><b>{data.payslip ? 'Ready' : 'None yet'}</b></Link></div>
        <div className="row wrap"><Link className="btn primary" href="/a/timeoff/mine?new=1">Apply for leave</Link><Link className="btn" href="/r/ticket/new">Raise a ticket</Link>{data.approvals > 0 && <Link className="btn" href="/a/approvals/inbox">{data.approvals} to approve</Link>}</div>
      </div>
      <div className="stack">
        <Panel title={`${data.tasks.length} task${data.tasks.length === 1 ? '' : 's'}`}>{data.tasks.map(t => <Link key={t.id} href={t.link} className="act"><Chip tone={t.overdue ? 'danger' : 'info'}>{fdate(t.due, true)}</Chip><span>{t.summary}</span></Link>)}{!data.tasks.length && <span className="muted">Nothing waiting for you.</span>}</Panel>
        {data.notices.length > 0 && <Panel title="Announcements">{data.notices.map(n => <div key={n.model + n.id} className="act" style={{ alignItems: 'flex-start' }}><Icon name="megaphone" size={16} style={{ marginTop: 3 }} /><span className="grow"><b>{n.title}</b>{n.body && <div className="muted">{n.body}</div>}</span>{n.ack_required && (n.acked ? <Chip tone="success">Acknowledged</Chip> : <button className="btn sm" onClick={() => ack(n)}>Acknowledge</button>)}</div>)}</Panel>}
      </div>
      {data.team && <Panel title="My team today" action={<Link href="/a/dashboards/team">Team dashboard</Link>}>
        {[['in', 'Inside', 'success'], ['leave', 'On leave', 'info'], ['out', 'Not in', '']].map(([k, l, t]) => <div key={k} className="row wrap" style={{ padding: '4px 0' }}><Chip tone={t}>{l} {data.team[k].length}</Chip>{data.team[k].map(p => <Link key={p.id} href={`/r/employee/${p.id}`} title={p.name}><Avatar name={p.name} size={26} /></Link>)}</div>)}
        {data.probation.map(p => <div key={p.id} className="act"><Chip tone="warning">Probation ends {fdate(p.date, true)}</Chip><Link href={`/r/employee/${p.id}`}>{p.name}</Link></div>)}</Panel>}
    </div></section>;
}
export function EmployeePanel() { // FR-24.2 search panel with live counts (Fig 1, marker 3)
  const nav = useNav(); const { data } = useLoad(() => x('searchPanel'), []); const d = nav.q.get('d'), l = nav.q.get('l');
  if (!data) return <aside className="spanel"><Skeleton rows={8} /></aside>;
  const tree = (parent, depth) => data.departments.filter(z => (z.parent || null) === parent).map(z => <div key={z.id}><button className={String(z.id) === d ? 'on' : ''} style={{ paddingLeft: 10 + depth * 16 }} onClick={() => nav.setQ({ d: String(z.id) === d ? null : z.id })}><span>{z.name}</span><span className="num">{z.count}</span></button>{tree(z.id, depth + 1)}</div>);
  return <aside className="spanel" aria-label="Filter by department and location"><h6>DEPARTMENT</h6><button className={!d ? 'on' : ''} onClick={() => nav.setQ({ d: null })}><span>All</span><span className="num">{data.total}</span></button>{tree(null, 0)}
    <h6 style={{ marginTop: 20 }}>LOCATION</h6>{data.locations.map(z => <button key={z.id} className={String(z.id) === l ? 'on' : ''} onClick={() => nav.setQ({ l: String(z.id) === l ? null : z.id })}><span>{z.name}</span><span className="num">{z.count}</span></button>)}</aside>;
}

// ============================== time off (PRD 7.8, Fig 3) ==============================
export function LeaveSheet({ init, types, cards, onClose, onDone }) {
  const { toast } = useApp(); const [v, setV] = useState({ unit: 'full', from: today(), to: today(), ...init }); const [p, setP] = useState(null); const [busy, setBusy] = useState(false);
  const t = types.find(z => z.id === Number(v.type));
  useEffect(() => { if (!v.type || !v.from || !v.to) return setP(null); const h = setTimeout(() => x('leavePreview', v).then(setP).catch(() => {}), 200); return () => clearTimeout(h); }, [JSON.stringify(v)]); // eslint-disable-line
  const submit = async () => { setBusy(true); try { const r = await api('r/leave', { method: 'POST', body: { ...v, type: Number(v.type) } }); await api(`r/leave/${r.id}/do/submit`, { method: 'POST', body: {} }); toast(`Leave request sent to ${p?.approver || 'your approver'}`); onDone(); } catch (e) { toast(e.message, { error: true }); } setBusy(false); };
  const blocked = !p || p.hard.length > 0;
  return <Dialog side title="Apply for leave" onClose={onClose} footer={<button className="btn primary" style={{ flex: 1 }} disabled={blocked || busy} onClick={submit}>{busy ? 'Sending…' : 'Submit request'}</button>}>
    <div className="stack">
      <div><label className="lbl" htmlFor="lv-type">Type</label><select id="lv-type" className="select" value={v.type || ''} onChange={e => setV({ ...v, type: e.target.value, unit: 'full' })}><option value="">Choose…</option>{types.map(z => { const c = cards.find(k => k.type === z.id); return <option key={z.id} value={z.id}>{z.name}{c && !c.unlimited ? ` (${c.remaining - c.pending} left)` : ''}</option>; })}</select></div>
      <div className="row"><div className="grow"><label className="lbl" htmlFor="lv-from">From</label><input id="lv-from" type="date" className="input" value={v.from} onChange={e => setV({ ...v, from: e.target.value, to: e.target.value > v.to || v.unit !== 'full' ? e.target.value : v.to })} /></div>
        <div className="grow"><label className="lbl" htmlFor="lv-to">To</label><input id="lv-to" type="date" className="input" value={v.to} min={v.from} disabled={v.unit !== 'full'} onChange={e => setV({ ...v, to: e.target.value })} /></div></div>
      <div className="row wrap" role="radiogroup" aria-label="Duration">{[['full', 'Full day'], ...(t && t.unit !== 'day' ? [['first_half', 'First half'], ['second_half', 'Second half']] : []), ...(t?.unit === 'hour' ? [['hours', 'Hours']] : [])].map(([k, l]) => <button key={k} role="radio" aria-checked={v.unit === k} className={`btn sm ${v.unit === k ? 'primary' : ''}`} onClick={() => setV({ ...v, unit: k, to: k === 'full' ? v.to : v.from })}>{l}</button>)}
        {v.unit === 'hours' && <input type="number" className="input" style={{ width: 90 }} aria-label="Hours" min="1" max="8" value={v.hours || ''} onChange={e => setV({ ...v, hours: Number(e.target.value) })} />}</div>
      <div><label className="lbl" htmlFor="lv-reason">Reason</label><textarea id="lv-reason" className="input" value={v.reason || ''} onChange={e => setV({ ...v, reason: e.target.value })} /></div>
      {p?.needsDoc && <div><label className="lbl">Supporting document (required)</label><FileInput value={v.attachment} onChange={a => setV({ ...v, attachment: a })} capture /></div>}
      {p && !p.hard.length && <div className="banner info" aria-live="polite"><div><b>{p.days} day{p.days === 1 ? '' : 's'}</b>{p.after != null && <>, balance after: <b>{p.after}</b></>}, approver: <b>{p.approver}</b>{p.sandwich && <div>Weekly offs and holidays between your leave days are counted ({p.policy} policy).</div>}{p.team.length > 0 && <div>Also away then: {p.team.join(', ')}</div>}</div></div>}
      {p?.hard.map(h => <div key={h} className="banner danger" role="alert"><div>{h}</div></div>)}
      {p && !p.hard.length && p.soft.map(s => <div key={s} className="banner warning"><div>{s}. You can still submit.</div></div>)}
    </div></Dialog>;
}
function MyTime() {
  const nav = useNav(); const { data, reload, error } = useLoad(() => x('myTimeOff'), []); const [month, setMonth] = useState(today().slice(0, 7)); const [pick, setPick] = useState(null); const [sheet, setSheet] = useState(nav.q.get('new') ? {} : null); const [drag, setDrag] = useState(null);
  if (error) return <div className="content"><ErrorBanner error={error} retry={reload} /></div>; if (!data) return <div className="content"><Skeleton rows={10} /></div>;
  const color = id => data.types.find(t => t.id === id)?.color || 'var(--info)'; const events = {};
  for (const h of data.holidays) (events[h.date] ||= []).push({ label: h.name, cls: 'holiday' });
  for (const l of data.leaves.filter(z => !pick || z.type === pick)) for (let d = l.from; d <= l.to; d = addDays(d, 1)) (events[d] ||= []).push({ label: ['to_approve', 'second'].includes(l.state) ? `${l.name} (to approve)` : l.state === 'draft' ? `${l.name} (draft)` : l.state === 'refused' ? `${l.name} (refused)` : l.name, href: `/r/leave/${l.id}`, color: l.state === 'refused' ? 'var(--muted)' : color(l.type), cls: l.state === 'approved' ? '' : 'pending' });
  const onDay = (d, how) => { if (how === 'down') setDrag([d, d]); else if (how === 'enter' && drag) setDrag([drag[0], d]); else if ((how === 'up' && drag) || how === 'click') { const a = drag || [d, d]; const [from, to] = a[0] <= a[1] ? a : [a[1], a[0]]; setDrag(null); setSheet({ from, to, type: pick || '' }); } };
  const hint = data.types.find(t => t.id === pick)?.hint || data.types.find(t => t.hint)?.hint;
  return <>
    <Head title="My Time Off"><button className="btn primary" id="hrms-new" onClick={() => setSheet({ type: pick || '' })}>New Time Off</button><Link className="btn" href="/r/leave_alloc/new">Allocation Request</Link></Head>
    <div className="content"><div className="page stack gap16">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16 }}>{data.cards.map(c => <button key={c.type} className={`card bal ${pick === c.type ? 'on' : ''}`} style={{ '--c': c.color }} aria-pressed={pick === c.type} onClick={() => setPick(pick === c.type ? null : c.type)}>
        <span className="muted b">{c.name}</span><b className="num">{c.unlimited ? c.taken : c.remaining}</b><span className="muted">{c.unlimited ? 'days taken' : c.entitlement ? `of ${c.entitlement} days` : 'days'}</span>
        <div className="b" style={{ fontSize: 13, minHeight: 20, marginTop: 4 }}>{c.pendingCount ? `${c.pending} pending` : c.accrual ? `Accrues ${c.accrual}/mo` : c.expires ? `Expires ${fdate(c.expires, true)}` : ''}</div></button>)}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 340px)', gap: 16, alignItems: 'start' }} className="timeoff-grid">
        <MonthGrid {...{ month, setMonth, events, onDay }} range={drag && (drag[0] <= drag[1] ? drag : [drag[1], drag[0]])} />
        <div className="stack">
          <Panel title="Legend"><div className="stack gap4"><span className="row"><i style={{ width: 14, height: 14, background: 'var(--info)', borderRadius: 3 }} />Approved</span><span className="row"><i style={{ width: 14, height: 14, border: '1.5px dashed var(--info)', borderRadius: 3 }} />Waiting approval</span><span className="row"><i style={{ width: 14, height: 14, background: 'var(--danger-bg)', borderRadius: 3 }} />Public holiday ({data.location} calendar)</span></div><p className="muted" style={{ marginBottom: 0 }}>Drag across days to start a request.</p></Panel>
          <Panel title="Team on leave this week">{data.team.map(t => <div key={t.id + t.from} className="row" style={{ padding: '5px 0' }}><Avatar name={t.name} size={28} /><span className="grow">{t.name}</span><span className="muted num">{fdate(t.from, true)}{t.to !== t.from ? ` to ${fdate(t.to, true)}` : ''}</span></div>)}{!data.team.length && <span className="muted">Nobody else is away.</span>}</Panel>
          {hint && <div className="card pad" style={{ borderLeft: '4px solid var(--warning)' }}><h3 style={{ fontSize: 15, marginBottom: 6 }}>Policy hint</h3><span className="muted">{hint}</span></div>}
        </div></div>
    </div></div>
    <style>{'@media (max-width: 900px) { .timeoff-grid { grid-template-columns: 1fr !important; } }'}</style>
    {sheet && <LeaveSheet init={sheet} types={data.types} cards={data.cards} onClose={() => setSheet(null)} onDone={() => { setSheet(null); reload(); }} />}
  </>;
}
function TeamLeave() { // manager timeline for the next four weeks, so overlaps are obvious
  const [from, setFrom] = useState(today()); const { data } = useLoad(() => x('teamLeave', { from, days: 28 }), [from]);
  const days = Array.from({ length: 28 }, (_, i) => addDays(from, i));
  return <><Head title="Team timeline"><button className="btn sm icon" aria-label="Earlier" onClick={() => setFrom(addDays(from, -7))}><Icon name="left" size={16} /></button><button className="btn sm" onClick={() => setFrom(today())}>Today</button><button className="btn sm icon" aria-label="Later" onClick={() => setFrom(addDays(from, 7))}><Icon name="chev" size={16} /></button><span className="muted">{fdate(from, true)} to {fdate(days[27])}</span></Head>
    <div className="content"><div className="card table-wrap">{!data ? <Skeleton /> : <table className="list" style={{ tableLayout: 'fixed', minWidth: 1100 }}><thead><tr><th style={{ width: 190 }}>EMPLOYEE</th>{days.map(d => <th key={d} style={{ padding: '10px 0', textAlign: 'center', background: d === today() ? 'var(--navy-50)' : new Date(d).getDay() === 0 ? '#fafbfd' : undefined }}>{+d.slice(8)}</th>)}</tr></thead>
      <tbody>{data.rows.map(r => <tr key={r.id}><td><Link href={`/r/employee/${r.id}`}>{r.name}</Link></td>{days.map(d => { const l = r.leaves.find(z => z.from <= d && z.to >= d); return <td key={d} style={{ padding: 2, background: new Date(d).getDay() === 0 ? '#fafbfd' : undefined }}>{l && <Link href={`/r/leave/${l.id}`} title={`${l.name}, ${title(l.state)}`} style={{ display: 'block', height: 20, borderRadius: 3, background: l.state === 'approved' ? l.color : 'transparent', border: l.state === 'approved' ? 0 : `1.5px dashed ${l.color}` }}><span className="sr">{l.name}</span></Link>}</td>; })}</tr>)}</tbody></table>}</div></div></>;
}
function YearEnd() { // FR-03.14 preview, confirm, reversible
  const { toast, ask } = useApp(); const [year, setYear] = useState(+today().slice(0, 4)); const { data, reload } = useLoad(() => x('yearEnd', { year }), [year]);
  const commit = async () => { if (!(await ask({ title: `Process year-end for ${year}?`, text: `${data.rows.length} balances will be carried forward, encashed or lapsed. You can undo this until payroll uses it.`, ok: 'Process year-end' }))) return; try { await x('yearEnd', { year, commit: true }); toast('Year-end processed'); reload(); } catch (e) { toast(e.message, { error: true }); } };
  return <><Head title="Year-end processing"><select className="select" style={{ width: 110 }} aria-label="Year" value={year} onChange={e => setYear(+e.target.value)}>{[0, 1, 2].map(i => <option key={i}>{+today().slice(0, 4) - i}</option>)}</select><button className="btn primary" disabled={!data?.rows.length} onClick={commit}>Process year-end</button><button className="btn" onClick={() => x('yearEndUndo', { year }).then(() => { toast('Year-end undone'); reload(); }).catch(e => toast(e.message, { error: true }))}>Undo</button></Head>
    <div className="content"><div className="card table-wrap">{!data ? <Skeleton /> : !data.rows.length ? <Empty title="No balances to process">Every remaining balance for this year is already zero.</Empty> : <table className="list"><thead><tr><th>EMPLOYEE</th><th>LEAVE TYPE</th><th className="r">REMAINING</th><th className="r">CARRY FORWARD</th><th className="r">ENCASH</th><th className="r">LAPSE</th></tr></thead><tbody>{data.rows.map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.type_name}</td><td className="r num">{r.remaining}</td><td className="r num">{r.carry || ''}</td><td className="r num">{r.encash || ''}</td><td className="r num">{r.lapse || ''}</td></tr>)}</tbody></table>}</div></div></>;
}

// ============================== approvals inbox (PRD 7.9, Fig 4) ==============================
const sla = a => { const d = Math.floor((new Date(a.sla_due) - new Date()) / 864e5); const sameDay = a.sla_due.slice(0, 10) === today(); return new Date(a.sla_due) < new Date() && !sameDay ? ['danger', `Overdue ${Math.max(1, -d)}d`] : sameDay ? ['warning', 'Due today'] : ['success', `${Math.max(1, d)}d left`]; };
function Inbox() {
  const { toast, ask, reloadHome, me } = useApp(); const { data, reload, error } = useLoad(() => api('approvals/inbox'), []); const [type, setType] = useState(null); const [sel, setSel] = useState([]); const [cur, setCur] = useState(null); const [remarks, setRemarks] = useState(''); const touch = useRef({});
  const rows = (data || []).filter(a => !type || a.type === type); const current = rows.find(a => a.id === cur) || rows[0];
  const decide = async (ids, decision, rem = remarks) => { if (decision !== 'approve' && !rem.trim()) { const r = await ask({ title: decision === 'info' ? 'Ask for more information' : `Refuse ${ids.length > 1 ? `${ids.length} requests` : 'this request'}?`, reason: true, reasonLabel: decision === 'info' ? 'What do you need?' : ids.length > 1 ? 'One reason for all selected requests' : 'Remarks', danger: decision === 'refuse', ok: decision === 'info' ? 'Send' : 'Refuse' }); if (!r) return; rem = r.reason; }
    try { await api('approvals/decide', { method: 'POST', body: { ids, decision, remarks: rem } }); toast(ids.length > 1 ? `${ids.length} requests ${decision === 'approve' ? 'approved' : 'refused'}` : `${data.find(a => a.id === ids[0])?.type_label} ${{ approve: 'approved', refuse: 'refused', info: 'sent back for information' }[decision]}`); setSel([]); setRemarks(''); reload(); reloadHome(); } catch (e) { toast(e.message, { error: true }); } };
  const delegate = async () => { const r = await ask({ title: 'Delegate my approvals', text: 'While you are away, requests waiting for you can also be decided by your delegate. Every decision shows who made it.', fields: [{ name: 'to', label: 'Delegate to', type: 'm2o', rel: 'employee', required: true }, { name: 'start', label: 'From', type: 'date', required: true }, { name: 'end', label: 'Until', type: 'date', required: true }], values: { start: today(), end: addDays(today(), 7) }, ok: 'Delegate' }); if (!r) return; api('r/delegation', { method: 'POST', body: { ...r, from: me.employee } }).then(() => toast('Delegation saved')).catch(e => toast(e.message, { error: true })); };
  if (error) return <div className="content"><ErrorBanner error={error} retry={reload} /></div>;
  const counts = {}; for (const a of data || []) counts[a.type] = (counts[a.type] || 0) + 1; const labels = Object.fromEntries((data || []).map(a => [a.type, a.type_label]));
  return <><Head title="To Approve">{sel.length > 0 && <><Chip tone="navy">{sel.length} selected</Chip><button className="btn success" onClick={() => decide(sel, 'approve', '')}>Approve selected</button><button className="btn danger" onClick={() => decide(sel, 'refuse', '')}>Refuse selected</button></>}<button className="btn" onClick={delegate}>Delegate</button></Head>
    <div className="content">{!data ? <div className="card"><Skeleton rows={8} h={30} /></div> : !data.length ? <div className="card"><Empty title="No pending approvals. You're all caught up."><Link className="btn" href="/a/approvals/mine">See my own requests</Link></Empty></div> :
      <div style={{ display: 'grid', gridTemplateColumns: '220px minmax(0, 1fr) minmax(280px, 380px)', gap: 16, alignItems: 'start' }} className="inbox-grid">
        <div className="card spanel" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><button className={!type ? 'on' : ''} onClick={() => setType(null)}><span>All</span><span className="num">{data.length}</span></button>{Object.entries(counts).map(([t, n]) => <button key={t} className={type === t ? 'on' : ''} onClick={() => setType(t)}><span>{labels[t]}</span><span className="num">{n}</span></button>)}</div>
        <div className="card table-wrap"><table className="list cards"><thead><tr><th style={{ width: 36 }}><input type="checkbox" className="check" aria-label="Select all" checked={sel.length === rows.length && rows.length > 0} onChange={e => setSel(e.target.checked ? rows.map(a => a.id) : [])} /></th><th>TYPE</th><th>REQUEST</th><th>REQUESTED BY</th><th>DEPARTMENT</th><th>LEVEL</th><th>SLA</th><th /></tr></thead>
          <tbody>{rows.map(a => { const [tn, tx] = sla(a); return <tr key={a.id} className={`rec ${sel.includes(a.id) || current?.id === a.id ? 'sel' : ''}`} onClick={() => setCur(a.id)}
            onTouchStart={e => (touch.current = { x: e.touches[0].clientX, id: a.id })} onTouchEnd={e => { const dx = e.changedTouches[0].clientX - touch.current.x; if (touch.current.id === a.id && Math.abs(dx) > 90) decide([a.id], dx > 0 ? 'approve' : 'refuse', ''); }}>
            <td onClick={e => e.stopPropagation()}><input type="checkbox" className="check" aria-label={`Select ${a.summary}`} checked={sel.includes(a.id)} onChange={e => setSel(e.target.checked ? [...sel, a.id] : sel.filter(i => i !== a.id))} /></td>
            <td><Chip tone="info">{a.type_label}</Chip></td><td style={{ whiteSpace: 'normal', minWidth: 200 }}><b>{a.summary}</b></td><td>{a.requester_name}</td><td className="muted">{a.department_name}</td><td className="num">{a.level_text}</td><td><Chip tone={tn}>{tx}</Chip></td>
            <td onClick={e => e.stopPropagation()}><span className="row"><button className="btn sm success" onClick={() => decide([a.id], 'approve', '')}>Approve</button><button className="btn sm danger" onClick={() => decide([a.id], 'refuse', '')}>Refuse</button></span></td></tr>; })}</tbody></table>
          <p className="muted center" style={{ margin: 10 }}>On a phone, swipe right to approve and left to refuse.</p></div>
        {current && <aside className="card pad stack" aria-label="Request details"><div><h2 style={{ fontSize: 17 }}>{current.info.title || `${current.type_label}, ${current.requester_name}`}</h2><div className="muted">{current.info.subtitle || current.summary}</div></div>
          <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12 }}>{(current.info.lines || []).map(l => <div key={l.label} style={{ padding: '3px 0' }}>{l.label}: {l.before !== undefined && <><span className="diff-old">{String(l.before)}</span> </>}<b>{String(l.after)}</b></div>)}</div>
          <div><h3 style={{ fontSize: 15, marginBottom: 6 }}>Approval path</h3><div className="row"><Icon name="check" size={15} style={{ color: 'var(--success)' }} />Submitted by {current.requester_name}, {fdate(current.submitted, true)}</div>
            {current.steps.map((s, i) => <div key={i} className="row"><Icon name={s.state === 'approved' ? 'check' : 'clock'} size={15} style={{ color: { approved: 'var(--success)', pending: 'var(--warning)' }[s.state] || '#c3cad5' }} /><span className={s.state === 'pending' ? 'b' : ''}>{s.label}</span><span className="muted">{s.state === 'pending' ? 'waiting' : s.state === 'approved' ? `approved by ${s.by_name}` : ''}</span></div>)}</div>
          <div><label className="lbl" htmlFor="rem">Remarks</label><textarea id="rem" className="input" value={remarks} onChange={e => setRemarks(e.target.value)} /></div>
          <div className="row wrap"><button className="btn success" onClick={() => decide([current.id], 'approve')}>Approve</button><button className="btn danger" onClick={() => decide([current.id], 'refuse')}>Refuse</button><button className="btn" onClick={() => decide([current.id], 'info')}>Ask for info</button><Link className="right" href={`/r/${current.model}/${current.record}`}>Open record</Link></div></aside>}
      </div>}</div>
    <style>{'@media (max-width: 1279px) { .inbox-grid { grid-template-columns: 1fr !important; } }'}</style></>;
}
function MyRequests() {
  const { data } = useLoad(() => api('approvals/mine'), []);
  return <><Head title="My Requests" /><div className="content"><div className="card table-wrap">{!data ? <Skeleton /> : !data.length ? <Empty title="You have not raised any requests yet"><Link className="btn primary" href="/a/timeoff/mine?new=1">Apply for leave</Link></Empty> :
    <table className="list cards"><thead><tr><th>TYPE</th><th>REQUEST</th><th>SUBMITTED</th><th>WAITING FOR</th><th>STATUS</th></tr></thead><tbody>{data.map(a => <tr key={a.id} className="rec"><td><Chip tone="info">{a.type_label}</Chip></td><td><Link className="b" href={`/r/${a.model}/${a.record}`}>{a.summary}</Link></td><td>{fdt(a.submitted)}</td><td>{a.steps.find(s => s.state === 'pending')?.label || '-'}</td><td><Chip tone={{ pending: 'info', approved: 'success', refused: 'danger', needs_info: 'warning' }[a.state]}>{title(a.state)}</Chip></td></tr>)}</tbody></table>}</div></div></>;
}

// ============================== attendance (PRD 7.10, Fig 5) ==============================
const T0 = 8 * 60, T1 = 20 * 60; const mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5); const pos = t => `${Math.max(0, Math.min(100, ((mins(t) - T0) / (T1 - T0)) * 100))}%`; const width = (a, b) => `${Math.max(0.6, ((Math.min(mins(b), T1) - Math.max(mins(a), T0)) / (T1 - T0)) * 100)}%`;
function DayDrawer({ employee, date, onClose, onChange }) {
  const { toast, me } = useApp(); const { data } = useLoad(() => x('employeeDay', { employee, date }), [employee, date]); const [c, setC] = useState(null);
  const send = async () => { try { await api('r/regularization', { method: 'POST', body: { ...c, employee, date } }); toast('Correction request sent for approval'); setC(null); onChange(); onClose(); } catch (e) { toast(e.message, { error: true }); } };
  return <Dialog side title={data ? `${data.name}, ${fdate(date)}` : 'Day'} onClose={onClose} footer={!c ? <button className="btn primary" onClick={() => setC({ kind: 'missed_punch' })}>{employee === me.employee ? 'Request correction' : 'Resolve with a correction'}</button> : <><button className="btn" onClick={() => setC(null)}>Back</button><button className="btn primary" onClick={send}>Send for approval</button></>}>
    {!data ? <Skeleton rows={5} /> : c ? <div className="stack">
      {data.locked && <div className="banner warning"><div>This month is locked for payroll. An approved correction is paid as an arrear or recovered in the next payroll; the locked month does not change.</div></div>}
      <div><label className="lbl">What happened</label><Input f={{ type: 'sel', options: ['missed_punch', 'field_duty', 'wrong_punch'] }} value={c.kind} onChange={v => setC({ ...c, kind: v })} /></div>
      <div className="row"><div className="grow"><label className="lbl">{c.kind === 'field_duty' ? 'Left at' : 'Actual entry'}</label><input type="time" className="input" value={c.in_time || ''} onChange={e => setC({ ...c, in_time: e.target.value })} /></div><div className="grow"><label className="lbl">{c.kind === 'field_duty' ? 'Back at' : 'Actual exit'}</label><input type="time" className="input" value={c.out_time || ''} onChange={e => setC({ ...c, out_time: e.target.value })} /></div></div>
      <div><label className="lbl">Reason</label><textarea className="input" value={c.reason || ''} onChange={e => setC({ ...c, reason: e.target.value })} /></div></div>
    : <div className="stack"><div className="row"><b className="grow">On premises: {data.row.total}</b>{data.row.note && <Chip tone={{ danger: 'danger', info: 'info', warn: 'warning' }[data.row.tone]}>{data.row.note}</Chip>}</div>
      <p className="muted" style={{ margin: 0 }}>Premises time comes only from paired entry and exit events. It is not automatically payable working time.</p>
      <table className="list"><thead><tr><th>TIME</th><th>EVENT</th><th>SOURCE</th><th>DEVICE</th></tr></thead><tbody>{data.punches.map(p => <tr key={p.id}><td className="num b">{p.time}</td><td><Chip tone={p.point === 'in' ? 'success' : ''}>{p.point === 'in' ? 'Entry' : p.point === 'out' ? 'Exit' : 'Punch'}</Chip></td><td>{title(p.source)}</td><td className="muted">{p.device}</td></tr>)}</tbody></table>
      {!data.punches.length && <p className="muted">No entry or exit events on this day.</p>}
      <div><div className="sect">PAIRING RESULT</div>{data.row.intervals.map((i, k) => <div key={k} className="num">{i.in} to {i.out} ({hm(mins(i.out) - mins(i.in))})</div>)}{data.row.open && <div className="num">{data.row.open} to now (open entry)</div>}{data.row.exceptions.map(e => <div key={e} style={{ color: 'var(--danger-text)' }}>{e}</div>)}</div></div>}
  </Dialog>;
}
function DayView() {
  const nav = useNav(); const { me, toast } = useApp(); const date = nav.q.get('date') || today(); const loc = nav.q.get('loc') ?? String(me.location || ''); const dep = nav.q.get('dep') || ''; const emp = nav.q.get('employee') || '';
  const { data, reload, error } = useLoad(() => x('dayView', { date, location: loc || null, department: dep || null, employee: emp || null }), [date, loc, dep, emp]); const { data: locs } = useLoad(() => api('r/location'), []); const { data: deps } = useLoad(() => api('r/department'), []); const [open, setOpen] = useState(null);
  const hours = Array.from({ length: 13 }, (_, i) => `${pad(8 + i)}:00`); const k = data?.kpis;
  const exp = () => downloadCsv(`entry-exit-${date}.csv`, ['Employee', 'First entry', 'Last exit', 'On premises', 'Note'], data.rows.map(r => [r.name, r.intervals[0]?.in || r.open || '', r.intervals.at(-1)?.out || '', r.total, r.note || '']));
  return <><Head title={`Entry / Exit, ${new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' })} ${fdate(date)}`}>
    <button className="btn sm icon" aria-label="Previous day" onClick={() => nav.setQ({ date: addDays(date, -1) })}><Icon name="left" size={16} /></button><button className="btn sm" onClick={() => nav.setQ({ date: null })}>Today</button><button className="btn sm icon" aria-label="Next day" disabled={date >= today()} onClick={() => nav.setQ({ date: addDays(date, 1) })}><Icon name="chev" size={16} /></button>
    <select className="select" style={{ width: 170 }} aria-label="Location" value={loc} onChange={e => nav.setQ({ loc: e.target.value })}><option value="">All locations</option>{(locs?.rows || []).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
    <select className="select" style={{ width: 190 }} aria-label="Department" value={dep} onChange={e => nav.setQ({ dep: e.target.value })}><option value="">All departments</option>{(deps?.rows || []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
    {emp && <span className="facet">One employee<button aria-label="Show everyone" onClick={() => nav.setQ({ employee: null })}>×</button></span>}
    <button className="btn right" disabled={!data} onClick={exp}>Export</button></Head>
    <div className="content"><div className="page stack gap16">{error ? <ErrorBanner error={error} retry={reload} /> : !data ? <div className="card"><Skeleton rows={9} h={26} /></div> : <>
      <div className="kpis">{[['Expected', k.expected], ['Inside now', k.inside], ['Exited', k.exited], ['On leave', k.leave], ['Exceptions', k.exceptions, k.exceptions ? 'danger' : '', '/a/attendance/exceptions'], ['Devices online', `${k.online} / ${k.devices}`, k.online < k.devices ? 'danger' : '', '/a/attendance/devices']].map(([l, v, t, href]) => href ? <Link key={l} href={href} className={`card kpi ${t}`}><small>{l}</small><b className="num">{v}</b></Link> : <div key={l} className={`card kpi ${t || ''}`}><small>{l}</small><b className="num">{v}</b></div>)}</div>
      <div className="card pad"><div className="tl">
        <div className="hours">{hours.slice(0, 12).map(h => <span key={h}>{h}</span>)}</div>
        {data.isToday && mins(data.now) >= T0 && mins(data.now) <= T1 && <div className="now" style={{ left: `calc(var(--tl-left) + (100% - var(--tl-left) - var(--tl-right)) * ${(mins(data.now) - T0) / (T1 - T0)})` }} title={`Now ${data.now}`} />}
        {data.rows.map(r => <div className="r" key={r.id} role="button" tabIndex={0} onClick={() => setOpen(r.id)} onKeyDown={e => e.key === 'Enter' && setOpen(r.id)} aria-label={`${r.name}: ${r.total}${r.note ? ', ' + r.note : ''}`}>
          <span className="row ellipsis"><Avatar name={r.name} size={28} /><b className="ellipsis">{r.name}</b></span>
          <div className="track">{r.leave && <span className="bar leave" style={{ left: 0, width: '100%' }}>{r.leave}</span>}
            {r.field.map((f, i) => <span key={'f' + i} className="bar field" style={{ left: pos(f.in), width: width(f.in, f.out) }} />)}
            {r.intervals.map((i, n) => <span key={n} className="bar" style={{ left: pos(i.in), width: width(i.in, i.out) }} title={`${i.in} to ${i.out}`} />)}
            {r.dangling.map(t => <span key={t} className="bar dangling" style={{ left: pos(t) }} title={`Entry at ${t} without exit`} />)}
            {r.open && <span className="bar open" style={{ left: pos(r.open), width: width(r.open, data.now) }} title={`Inside since ${r.open}`} />}</div>
          <span className="row" style={{ paddingLeft: 12 }}><b className="num nowrap">{r.total}</b>{r.note && <span className="note ellipsis" style={{ color: { danger: 'var(--danger-text)', info: 'var(--info-text)', warn: 'var(--warning-text)' }[r.tone], fontSize: 13 }}>{r.tone === 'danger' && '! '}{r.note}</span>}</span></div>)}
        {!data.rows.length && <Empty title="Nobody to show for this filter" />}
      </div></div>
      <div className="row wrap muted" style={{ gap: 20 }}><span className="row"><i style={{ width: 14, height: 14, background: 'var(--navy)', borderRadius: 3 }} />Paired entry/exit</span><span className="row"><i style={{ width: 14, height: 14, background: 'var(--success)', borderRadius: 3 }} />Inside now (open entry)</span><span className="row"><i style={{ width: 14, height: 14, border: '1.5px dashed var(--info)', borderRadius: 3 }} />Approved field duty</span><span className="b" style={{ color: 'var(--danger-text)' }}>! Exception for review</span><span className="b" style={{ color: 'var(--red)' }}>| Now</span></div></>}
    </div></div>
    <style>{'.tl { --tl-left: 220px; --tl-right: 260px; } @media (max-width: 1279px) { .tl { --tl-left: 150px; --tl-right: 150px; } } @media (max-width: 767px) { .tl { --tl-left: 96px; --tl-right: 76px; } }'}</style>
    {open && <DayDrawer employee={open} date={date} onClose={() => setOpen(null)} onChange={reload} />}</>;
}
function Exceptions() {
  const { data } = useLoad(() => x('exceptions'), []); const [open, setOpen] = useState(null);
  return <><Head title="Attendance exceptions" /><div className="content"><div className="card table-wrap">{!data ? <Skeleton /> : !data.length ? <Empty title="No exceptions in the last two weeks" /> : <table className="list cards"><thead><tr><th>DATE</th><th>EMPLOYEE</th><th>ISSUE</th><th>CORRECTION</th><th /></tr></thead><tbody>{data.map((e, i) => <tr key={i} className="rec" onClick={() => setOpen(e)}><td>{fdate(e.date)}</td><td className="b">{e.name}</td><td style={{ color: 'var(--danger-text)' }}>{e.issue}</td><td>{e.pending ? <Chip tone="info">Waiting approval</Chip> : <span className="muted">None raised</span>}</td><td><button className="btn sm">Open day</button></td></tr>)}</tbody></table>}</div>
    <p className="muted">Missing, duplicate or inconsistent events are flagged for review. Time is never assumed.</p></div>{open && <DayDrawer employee={open.employee} date={open.date} onClose={() => setOpen(null)} onChange={() => {}} />}</>;
}
function AttReport() { // PRD 12.3: first entry, last exit, on-premises duration
  const [date, setDate] = useState(today()); const { data } = useLoad(() => x('dayView', { date }), [date]);
  return <><Head title="First in, last out and on-premises time"><input type="date" className="input" style={{ width: 170 }} aria-label="Date" value={date} max={today()} onChange={e => setDate(e.target.value)} /><button className="btn right" disabled={!data} onClick={() => downloadCsv(`premises-${date}.csv`, ['Employee', 'First entry', 'Last exit', 'On premises', 'Exceptions'], data.rows.map(r => [r.name, r.intervals[0]?.in || r.open || '', r.intervals.at(-1)?.out || '', r.total, r.exceptions.join('; ')]))}>Export</button></Head>
    <div className="content"><div className="card table-wrap">{!data ? <Skeleton /> : <table className="list"><thead><tr><th>EMPLOYEE</th><th>FIRST ENTRY</th><th>LAST EXIT</th><th>ON PREMISES</th><th>EXCEPTIONS</th></tr></thead><tbody>{data.rows.map(r => <tr key={r.id}><td className="b">{r.name}</td><td className="num">{r.intervals[0]?.in || r.open || '-'}</td><td className="num">{r.intervals.at(-1)?.out || '-'}</td><td className="num">{r.total}</td><td style={{ color: 'var(--danger-text)' }}>{r.exceptions.join('; ')}</td></tr>)}</tbody></table>}</div></div></>;
}
function Kiosk() { // PRD 7.10 kiosk mode: scan badge or enter PIN, confirmation, auto-return after 5 seconds
  const [on, setOn] = useState(false); const [code, setCode] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [clock, setClock] = useState(''); const ref = useRef();
  useEffect(() => { const t = setInterval(() => setClock(new Date().toTimeString().slice(0, 5)), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!res && on) ref.current?.focus(); if (res) { const t = setTimeout(() => setRes(null), 5000); return () => clearTimeout(t); } }, [res, on]);
  const go = async e => { e.preventDefault(); setErr(''); try { setRes(await x('kioskPunch', { code })); } catch (ex) { setErr(ex.message); } setCode(''); };
  if (!on) return <><Head title="Attendance kiosk" /><div className="content"><div className="card pad24 stack" style={{ maxWidth: 560 }}><p style={{ margin: 0 }}>Kiosk mode turns this tablet into a shared check-in point. Staff scan their badge or type their PIN; the screen confirms their name and time, then resets.</p><p className="muted" style={{ margin: 0 }}>Sign in on the kiosk tablet with a reception account so it has no access to HR or payroll data.</p><button className="btn primary" onClick={() => { setOn(true); document.documentElement.requestFullscreen?.().catch(() => {}); }}>Start kiosk mode</button></div></div></>;
  return <div className="kiosk">{res ? <div role="status" aria-live="assertive"><Avatar name={res.name} photo={res.photo} size={140} /><h1 style={{ fontSize: 44, margin: '20px 0 8px' }}>{res.name}</h1><div style={{ fontSize: 28 }}>Checked {res.point === 'in' ? 'in' : 'out'} at {res.time}</div></div>
    : <form onSubmit={go}><div className="clock num">{clock}</div><h1 style={{ fontSize: 30, margin: '8px 0 24px' }}>Scan badge or enter PIN</h1><label className="sr" htmlFor="kiosk-pin">Badge or PIN</label><input id="kiosk-pin" ref={ref} type="password" inputMode="numeric" autoComplete="off" value={code} onChange={e => setCode(e.target.value)} onBlur={() => setTimeout(() => ref.current?.focus(), 50)} />
      <div style={{ minHeight: 30, marginTop: 14, fontSize: 18 }} role="alert">{err}</div><button type="button" className="btn ghost" style={{ color: '#fff', position: 'fixed', bottom: 16, right: 16 }} onClick={() => { document.exitFullscreen?.().catch(() => {}); setOn(false); }}>Exit kiosk</button></form>}</div>;
}

export const SCREENS = { mytime: MyTime, teamleave: TeamLeave, yearend: YearEnd, inbox: Inbox, myrequests: MyRequests, dayview: DayView, exceptions: Exceptions, attreport: AttReport, kiosk: Kiosk, ...SCREENS2 };
