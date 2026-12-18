'use client';
// App shell (PRD 7.2): navy top bar with app menus, home tiles, command palette, activities,
// notifications, toasts, confirmation prompts, keyboard shortcuts and the mobile tab bar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { api, x, useLoad, useNav, AppCtx, Icon, Avatar, Chip, Dialog, AskDialog, Skeleton, ErrorBanner, flushOffline, fdate, fdt, rel, title } from './core';
import { appsFor, findMenu } from './apps';
import { Action } from './views';
import { RecordPage } from './form';
import { SCREENS, EssHome, EmployeePanel } from './screens';
import { supabase } from '@/lib/supabase/browser';

function Pop({ button, children, label, badge, width = 340 }) {
  const [open, setOpen] = useState(false); const ref = useRef();
  useEffect(() => { if (!open) return; const c = e => !ref.current?.contains(e.target) && setOpen(false); const k = e => e.key === 'Escape' && setOpen(false); document.addEventListener('mousedown', c); document.addEventListener('keydown', k); return () => { document.removeEventListener('mousedown', c); document.removeEventListener('keydown', k); }; }, [open]);
  return <span ref={ref} style={{ position: 'relative' }}><button className="tb-btn" aria-label={label} aria-expanded={open} onClick={() => setOpen(o => !o)}>{button}{badge > 0 && <span className="badge">{badge}</span>}</button>
    {open && <div className="pop" style={{ right: 0, top: 42, width, maxHeight: '70vh', overflow: 'auto' }} onClick={e => e.target.closest('a') && setOpen(false)}>{typeof children === 'function' ? children(() => setOpen(false)) : children}</div>}</span>;
}
function Activities() {
  const { data } = useLoad(() => x('myActivities'), []); const groups = {};
  for (const a of data || []) (groups[a.model_label || 'Other'] ||= []).push(a);
  if (!data) return <Skeleton rows={3} />; if (!data.length) return <div className="pad muted">No planned activities. You are all caught up.</div>;
  return Object.entries(groups).map(([g, as]) => <div key={g}><h5>{g.toUpperCase()} ({as.length})</h5>{as.map(a => <Link key={a.id} href={`/r/${a.model}/${a.record}`}><Chip tone={{ overdue: 'danger', today: 'warning', planned: 'success' }[a.state]}>{rel(a.due)}</Chip><span className="grow"><b>{a.summary}</b><br /><span className="muted">{a.record_name}</span></span></Link>)}</div>);
}
function Notifications({ onRead }) {
  const { data, reload } = useLoad(() => x('notifications'), []);
  useEffect(() => { if (data?.some(n => !n.read)) x('readNotifications').then(onRead).catch(() => {}); }, [data]); // eslint-disable-line
  if (!data) return <Skeleton rows={3} />; if (!data.length) return <div className="pad muted">No notifications yet.</div>;
  return data.map(n => <Link key={n.id} href={n.link || '/'} style={n.read ? null : { background: 'var(--info-bg)' }}><span className="grow"><b>{n.title}</b>{n.body && <><br /><span className="muted">{n.body}</span></>}<br /><small className="muted">{fdt(n.at)}</small></span></Link>);
}
function Palette({ apps, onClose }) { // FR-26.1
  const nav = useNav(); const [q, setQ] = useState(''); const [recs, setRecs] = useState([]); const [i, setI] = useState(0);
  useEffect(() => { if (q.length < 2) return setRecs([]); const t = setTimeout(() => x('search', { q }).then(setRecs).catch(() => {}), 180); return () => clearTimeout(t); }, [q]);
  const menus = useMemo(() => apps.flatMap(a => a.menus.map(m => ({ label: `${a.label} / ${m.label}`, href: `/a/${a.key}/${m.key}`, icon: a.icon }))), [apps]);
  const items = [...menus.filter(m => !q || m.label.toLowerCase().includes(q.toLowerCase())).slice(0, q ? 8 : 6), ...recs.map(r => ({ label: r.name, sub: r.sub, href: `/r/${r.model}/${r.id}`, icon: 'file' }))];
  const go = it => { if (it) { nav.go(it.href); onClose(); } };
  return <div className="overlay palette" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="dialog" role="dialog" aria-modal="true" aria-label="Command palette">
    <input autoFocus placeholder="Go to a menu or search a record…" aria-label="Search menus and records" value={q} onChange={e => { setQ(e.target.value); setI(0); }} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, items.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); } if (e.key === 'Enter') go(items[i]); if (e.key === 'Escape') onClose(); }} />
    <div className="pop" style={{ position: 'static', border: 0, boxShadow: 'none', maxHeight: '50vh', overflow: 'auto' }} role="listbox">{items.map((it, j) => <button key={it.href + j} role="option" aria-selected={j === i} className={`item ${j === i ? 'on' : ''}`} onMouseEnter={() => setI(j)} onClick={() => go(it)}><Icon name={it.icon} size={16} /><span className="grow">{it.label}</span>{it.sub && <span className="muted">{it.sub}</span>}</button>)}{!items.length && <div className="pad muted">Nothing found for "{q}".</div>}</div>
  </div></div>;
}
const SHORTCUTS = [['Ctrl + K', 'Command palette: go to a menu, record or action'], ['/', 'Focus the search bar'], ['Alt + N', 'New record'], ['Ctrl + S', 'Save changes'], ['Alt + D', 'Discard changes'], ['Alt + Left / Right', 'Previous / next record in the current list'], ['Alt + A / Alt + R', 'Approve / refuse the open request'], ['Shift + ?', 'Show all shortcuts']];
function Preferences({ me, onClose, toast }) { // FR-25.5 channel preferences within what HR allows
  const [p, setP] = useState(me.prefs?.channels || { email: true, whatsapp: false, push: true });
  return <Dialog title="Notification preferences" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => x('prefs', { prefs: { channels: p } }).then(() => { toast('Preferences saved'); onClose(); })}>Save preferences</button></>}>
    <p className="muted" style={{ marginTop: 0 }}>In-app notifications are always on. Messages on other channels never contain salary, bank, health or case details; they link back here.</p>
    {[['email', 'Email'], ['whatsapp', 'WhatsApp (needs your consent on the Privacy page)'], ['push', 'Mobile push']].map(([k, l]) => <label key={k} className="row" style={{ padding: '8px 0' }}><input type="checkbox" className="check" checked={!!p[k]} onChange={e => setP({ ...p, [k]: e.target.checked })} />{l}</label>)}</Dialog>;
}

function TopBar({ apps, app, menu, home, reloadHome, openPalette, setDialog }) {
  const { me, toast } = useApp2(); const nav = useNav(); const groups = {}; const flat = [];
  for (const m of app?.menus || []) m.group ? (groups[m.group] ||= []).push(m) : flat.push(m);
  const signOut = async () => { await supabase().auth.signOut(); location.href = '/login'; };
  return <header className="topbar">
    {nav.path.length > 0 && <button className="tb-btn" aria-label="Back" title="Back" onClick={() => (window.history.length > 1 ? nav.back() : nav.go('/'))}><Icon name="left" size={22} /></button>}
    <Link href="/" className="tb-btn" aria-label="Home, all apps"><Icon name="grid" size={22} /></Link>
    <Link href={app ? `/a/${app.key}/${app.menus[0].key}` : '/'} className="appname" style={{ textDecoration: 'none' }}>{app?.label || 'G-TEC HRMS'}</Link>
    <nav className="menus" aria-label={`${app?.label || 'App'} menus`}>{flat.map(m => <Link key={m.key} href={`/a/${app.key}/${m.key}`} className={`menu ${menu?.key === m.key ? 'active' : ''}`} aria-current={menu?.key === m.key ? 'page' : undefined}>{m.label}</Link>)}
      {Object.entries(groups).map(([g, ms]) => <details key={g} style={{ display: 'flex' }} onClick={e => e.target.closest('a') && e.currentTarget.removeAttribute('open')}><summary className={`menu ${ms.some(z => z.key === menu?.key) ? 'active' : ''}`} style={{ listStyle: 'none', cursor: 'pointer', height: '100%' }}>{g} <Icon name="down" size={14} /></summary><div className="pop" style={{ top: 52 }}>{ms.map(m => <Link key={m.key} href={`/a/${app.key}/${m.key}`}>{m.label}</Link>)}</div></details>)}</nav>
    <button className="tb-btn" aria-label="Search everything (Ctrl+K)" onClick={openPalette}><Icon name="search" /></button>
    <Pop label="Notifications" badge={home?.unread} button={<><Icon name="bell" /><span className="tb-label">Chat</span></>}>{() => <Notifications onRead={reloadHome} />}</Pop>
    <Pop label="My activities" badge={home?.activities} button={<><Icon name="clock" /><span className="tb-label">Activities</span></>}>{() => <Activities />}</Pop>
    {me.location_name && <span className="loc-pill">G-TEC Education, {me.location_name}</span>}
    <Pop label="Account menu" width={240} button={<Avatar name={me.name} size={30} />}>
      <div className="pad"><b>{me.name}</b><div className="muted">{me.login}</div></div>
      {me.employee && <Link href={`/r/employee/${me.employee}`}><Icon name="user" size={16} />My profile</Link>}
      <button className="item" onClick={() => setDialog(<Preferences me={me} toast={toast} onClose={() => setDialog(null)} />)}><Icon name="bell" size={16} />Preferences</button>
      <button className="item" onClick={() => setDialog(<Dialog title="Keyboard shortcuts" onClose={() => setDialog(null)}><table className="list"><tbody>{SHORTCUTS.map(([k, d]) => <tr key={k}><td><kbd>{k}</kbd></td><td style={{ whiteSpace: 'normal' }}>{d}</td></tr>)}</tbody></table></Dialog>)}><Icon name="help" size={16} />Shortcuts</button>
      <button className="item" onClick={signOut}><Icon name="out" size={16} />Sign out</button></Pop>
  </header>;
}
import { useApp as useApp2 } from './core';

function Home({ apps, home }) {
  const { me } = useApp2(); const nav = useNav();
  return <div className="content"><div className="page stack gap24">
    {me.employee && !nav.q.get('apps') && <EssHome />}
    <section aria-label="Apps"><h2 style={{ fontSize: 16, marginBottom: 8 }} className="muted">Apps</h2>
      <div className="tiles">{apps.map(a => <Link key={a.key} href={`/a/${a.key}/${a.menus[0].key}`} className="tile"><span className="ico" style={{ background: a.color }}><Icon name={a.icon} size={30} /></span>{home?.badge?.[a.key] > 0 && <span className="badge" aria-label={`${home.badge[a.key]} pending`}>{home.badge[a.key]}</span>}<b>{a.label}</b></Link>)}</div></section>
  </div></div>;
}

export default function App() {
  const nav = useNav(); const { data, error } = useLoad(() => api('me'), []); const home = useLoad(() => api('x/home', { method: 'POST', body: {} }), [nav.path.join('/')]);
  const [toasts, setToasts] = useState([]); const [asking, setAsking] = useState(null); const [palette, setPalette] = useState(false); const [dialog, setDialog] = useState(null);
  const toast = useCallback((msg, opt = {}) => { const id = Math.random(); setToasts(t => [...t, { id, msg, ...opt }]); setTimeout(() => setToasts(t => t.filter(z => z.id !== id)), opt.error ? 7000 : 4000); }, []);
  const ask = useCallback(a => new Promise(resolve => setAsking({ a, resolve })), []);
  const apps = useMemo(() => (data ? appsFor(data.user, data.can, data.meta) : []), [data]);
  useEffect(() => { const f = () => flushOffline().then(n => n && toast(`${n} item${n > 1 ? 's' : ''} captured offline ${n > 1 ? 'were' : 'was'} synced`)); f(); window.addEventListener('online', f); return () => window.removeEventListener('online', f); }, [toast]);
  useEffect(() => { const k = e => { const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
    else if (e.key === '/' && !typing) { e.preventDefault(); document.getElementById('hrms-search')?.focus(); }
    else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); document.getElementById('hrms-new')?.click(); }
    else if (e.key === '?' && e.shiftKey && !typing) setDialog(<Dialog title="Keyboard shortcuts" onClose={() => setDialog(null)}><table className="list"><tbody>{SHORTCUTS.map(([s, d]) => <tr key={s}><td><kbd>{s}</kbd></td><td style={{ whiteSpace: 'normal' }}>{d}</td></tr>)}</tbody></table></Dialog>); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  if (error) return <div className="content"><ErrorBanner error={error} retry={() => location.reload()} /></div>;
  if (!data) return <><div className="topbar" /><Skeleton rows={8} /></>;
  const me = data.user; const [a, b, c] = nav.path; let app, menu, body;
  if (a === 'a') { ({ app, menu } = findMenu(apps, b, c));
    if (!app || !menu) body = <div className="content"><div className="empty"><h3>This page is not available to you</h3><Link className="btn primary" href="/">Back to home</Link></div></div>;
    else if (menu.screen) { const [name, arg] = menu.screen.split(':'); const S = SCREENS[name]; body = S ? <S arg={arg} app={app} menu={menu} key={menu.screen} /> : null; }
    else body = <Action app={app} menu={menu} key={`${app.key}/${menu.key}`} panel={menu.panel ? <EmployeePanel /> : null} />; }
  else if (a === 'r') { ({ app, menu } = (() => { for (const ap of apps) for (const m of ap.menus) if (m.model === b) return { app: ap, menu: m }; return {}; })());
    body = b === 'payroll_run' && c !== 'new' ? <SCREENS.payrollrun id={c} key={c} /> : data.meta.models[b] ? <RecordPage model={b} id={c} key={`${b}/${c}`} /> : null; }
  else if (a === 'payslip') { app = apps.find(z => z.key === 'payroll'); body = <SCREENS.payslip id={b} />; }
  else if (a === 'kiosk') body = <SCREENS.kiosk />;
  else body = <Home apps={apps} home={home.data} />;
  const ctx = { me, meta: data.meta, can: data.can, apps, toast, ask, home: home.data, reloadHome: home.reload };
  const tab = (href, icon, label, n) => <Link href={href} className={(href.includes('?') ? nav.href === href : nav.href.split('?')[0] === href && !nav.q.get('apps')) ? 'on' : ''}><Icon name={icon} size={20} />{label}{n > 0 && <span className="badge" style={{ position: 'absolute', top: 6, right: '22%' }}>{n}</span>}</Link>;
  return <AppCtx.Provider value={ctx}>
    <a href="#main" className="sr">Skip to content</a>
    <TopBar {...{ apps, app, menu, home: home.data, reloadHome: home.reload, setDialog }} openPalette={() => setPalette(true)} />
    <main id="main">{body}</main>
    <nav className="tabbar" aria-label="Main">{tab('/', 'home', 'Home')}{tab('/a/attendance/day', 'clock', 'Attendance')}{tab('/a/timeoff/mine', 'plane', 'Leave')}{tab('/a/approvals/inbox', 'check', 'Approvals', home.data?.badge?.approvals)}{tab('/?apps=1', 'menu', 'More')}</nav>
    {palette && <Palette apps={apps} onClose={() => setPalette(false)} />}
    {dialog}
    {asking && <AskDialog ask={asking.a} done={v => { asking.resolve(v); setAsking(null); }} />}
    <div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className={`toast ${t.error ? 'error' : ''}`}><span className="grow">{t.msg}</span>{t.link && <Link href={t.link} style={{ color: '#9fd0ff', fontWeight: 700 }}>{t.linkLabel || 'Open'}</Link>}{t.undo && <button onClick={() => { t.undo(); setToasts(z => z.filter(q => q.id !== t.id)); }}>Undo</button>}</div>)}</div>
  </AppCtx.Provider>;
}
