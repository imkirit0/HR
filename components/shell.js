'use client';
// App shell: light architectural left sidebar, floating search & profile header,
// module sub-navigation tabs, mobile drawer + bottom tab bar, and command palette.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { setQueueUser } from '../lib/offline';
import { api, x, useLoad, useNav, useApp, AppCtx, Icon, Avatar, Chip, Dialog, AskDialog, Skeleton, ErrorBanner, flushOffline, fdt, rel } from './core';
import { appsFor, findMenu, workspacesFor } from './apps';
import { Action } from './views';
import { RecordPage } from './form';
import { SCREENS, EmployeePanel } from './screens';
import { EssHome } from './home';
import { supabase } from '@/lib/supabase/browser';

function useOutside(open, setOpen) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const c = e => !ref.current?.contains(e.target) && setOpen(false);
    const k = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', c);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', c); document.removeEventListener('keydown', k); };
  }, [open, setOpen]);
  return ref;
}

function Pop({ button, children, label, badge, width = 350, className = 'tb-circle' }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, setOpen);
  return (
    <span ref={ref} className="pop-anchor">
      <button className={className} aria-label={label} aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {button}
        {badge > 0 && <span className="badge alert">{badge}</span>}
      </button>
      {open && (
        <div className="pop pop-r" style={{ width }} onClick={e => e.target.closest('a') && setOpen(false)}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </span>
  );
}

function Activities() {
  const { data } = useLoad(() => x('myActivities'), []);
  const groups = {};
  for (const a of data || []) (groups[a.model_label || 'Other'] ||= []).push(a);
  if (!data) return <div className="pad"><Skeleton rows={3} /></div>;
  if (!data.length) return <div className="pad muted">No planned activities. You are all caught up.</div>;
  return (
    <>
      <div className="pop-head">
        <span>Activities</span>
        <span className="chip">{data.length}</span>
      </div>
      <div className="pop-list">
        {Object.entries(groups).map(([g, as]) => (
          <div key={g} className="stack gap4">
            <h5>{g} ({as.length})</h5>
            {as.map(a => (
              <Link key={a.id} href={`/r/${a.model}/${a.record}`} className="pop-item">
                <Chip tone={{ overdue: 'danger', today: 'warning', planned: 'success' }[a.state]}>{rel(a.due)}</Chip>
                <span className="pop-item-body">
                  <span className="pop-item-title">{a.summary}</span>
                  <span className="pop-item-sub">{a.record_name}</span>
                </span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Notifications({ onRead }) {
  const { data } = useLoad(() => x('notifications'), []);
  useEffect(() => {
    if (data?.some(n => !n.read)) x('readNotifications').then(onRead).catch(() => {});
  }, [data]); // eslint-disable-line
  if (!data) return <div className="pad"><Skeleton rows={3} /></div>;
  if (!data.length) return <div className="pad muted">No notifications yet.</div>;
  const unread = data.filter(n => !n.read).length;
  return (
    <>
      <div className="pop-head">
        <span>Notifications</span>
        {unread > 0 && <span className="chip info">{unread} new</span>}
      </div>
      <div className="pop-list">
        {data.map(n => (
          <Link key={n.id} href={n.link || '/'} className={`pop-item ${n.read ? '' : 'unread'}`}>
            {!n.read && <span className="pop-dot" aria-hidden="true" />}
            <span className="pop-item-body">
              <span className="pop-item-title">{n.title}</span>
              {n.body && <span className="pop-item-sub">{n.body}</span>}
              <span className="pop-item-time">{fdt(n.at)}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}

function Palette({ apps, onClose }) { // FR-26.1
  const nav = useNav();
  const [q, setQ] = useState('');
  const [recs, setRecs] = useState([]);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (q.trim().length < 2) return setRecs([]);
    const t = setTimeout(() => x('search', { q: q.trim() }).then(setRecs).catch(() => {}), 180);
    return () => clearTimeout(t);
  }, [q]);

  const { allMenus, defaults } = useMemo(() => {
    const wsByApp = {};
    for (const w of workspacesFor(apps)) for (const a of w.apps) wsByApp[a.key] = w.label;
    const all = apps.flatMap(a =>
      a.menus.map(m => ({
        label: m.label,
        sub: m.label.toLowerCase() === a.label.toLowerCase() ? wsByApp[a.key] : a.label,
        search: `${m.label} ${a.label} ${m.group || ''} ${wsByApp[a.key] || ''}`.toLowerCase(),
        href: `/a/${a.key}/${m.key}`,
        icon: a.icon,
        color: a.color,
        isPrimary: a.menus[0]?.key === m.key,
      }))
    );
    const homeItem = { label: 'Dashboard', sub: 'Home', search: 'dashboard home', href: '/', icon: 'home', color: 'var(--navy)' };
    const topApps = apps.slice(0, 6).map(a => ({
      label: a.menus[0]?.label === a.label ? a.label : `${a.label}: ${a.menus[0]?.label}`,
      sub: wsByApp[a.key],
      href: appHref(a),
      icon: a.icon,
      color: a.color,
    }));
    const org = all.find(m => m.href === '/a/employees/org');
    return { allMenus: all, defaults: [homeItem, ...topApps, ...(org ? [org] : [])].slice(0, 7) };
  }, [apps]);

  const term = q.trim().toLowerCase();
  const matchedMenus = useMemo(() => {
    if (!term) return defaults;
    return allMenus
      .filter(m => m.search.includes(term))
      .sort((a, b) => {
        const al = a.label.toLowerCase(), bl = b.label.toLowerCase();
        const as = al.startsWith(term) ? 0 : al.includes(term) ? 1 : 2;
        const bs = bl.startsWith(term) ? 0 : bl.includes(term) ? 1 : 2;
        return as - bs || (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0);
      })
      .slice(0, 8);
  }, [term, allMenus, defaults]);

  const items = [
    ...matchedMenus,
    ...recs.map(r => ({ label: r.name, sub: r.sub, href: `/r/${r.model}/${r.id}`, icon: 'file' })),
  ];
  const go = it => { if (it) { nav.go(it.href); onClose(); } };
  return (
    <div className="overlay palette" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          autoFocus
          placeholder="Jump to a module, menu, or search people and records…"
          aria-label="Search menus and records"
          value={q}
          onChange={e => { setQ(e.target.value); setI(0); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, items.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); }
            if (e.key === 'Enter') go(items[i]);
            if (e.key === 'Escape') onClose();
          }}
        />
        <div className="pop" style={{ position: 'static', border: 0, boxShadow: 'none', maxHeight: '52vh', overflow: 'auto', padding: 6 }} role="listbox">
          {items.map((it, j) => (
            <button key={it.href + j} role="option" aria-selected={j === i} className={`item ${j === i ? 'on' : ''}`} onMouseEnter={() => setI(j)} onClick={() => go(it)}>
              <Icon name={it.icon} size={16} style={it.color ? { color: it.color } : undefined} />
              <span className="grow ellipsis">{it.label}</span>
              {it.sub && <span className="muted" style={{ fontSize: 12, flex: 'none' }}>{it.sub}</span>}
            </button>
          ))}
          {!items.length && <div className="pad muted">Nothing found for &ldquo;{q}&rdquo;.</div>}
        </div>
      </div>
    </div>
  );
}

const SHORTCUTS = [
  ['Ctrl + K', 'Command palette: go to a menu, record or action'],
  ['/', 'Focus the search bar'],
  ['Alt + N', 'New record'],
  ['Ctrl + S', 'Save changes'],
  ['Alt + D', 'Discard changes'],
  ['Alt + Left / Right', 'Previous / next record in the current list'],
  ['Alt + A / Alt + R', 'Approve / refuse the open request'],
  ['Shift + ?', 'Show all shortcuts'],
];

function Preferences({ me, onClose, toast }) { // FR-25.5
  const [p, setP] = useState(me.prefs?.channels || { email: true, whatsapp: false, push: true });
  return (
    <Dialog
      title="Notification preferences"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={() => x('prefs', { prefs: { channels: p } }).then(() => { toast('Preferences saved'); onClose(); })}>Save preferences</button>
        </>
      }
    >
      <p className="muted" style={{ marginTop: 0 }}>
        In-app notifications are always on. Messages on other channels never contain salary, bank, health or case details; they link back here.
      </p>
      {[['email', 'Email'], ['whatsapp', 'WhatsApp (needs your consent on the Privacy page)'], ['push', 'Mobile push']].map(([k, l]) => (
        <label key={k} className="row" style={{ padding: '8px 0' }}>
          <input type="checkbox" className="check" checked={!!p[k]} onChange={e => setP({ ...p, [k]: e.target.checked })} />
          <span>{l}</span>
        </label>
      ))}
    </Dialog>
  );
}

const appHref = a => `/a/${a.key}/${a.menus[0].key}`;

export function AppRow({ a, badge, onPick }) {
  return (
    <Link href={appHref(a)} className="app-row" onClick={onPick}>
      <span className="app-ico" style={{ '--c': a.color }}><Icon name={a.icon} size={18} /></span>
      <span className="grow ellipsis">{a.label}</span>
      {badge?.[a.key] > 0 && <span className="badge alert" aria-label={`${badge[a.key]} pending`}>{badge[a.key]}</span>}
    </Link>
  );
}

function LeftRail({ apps, app, menu, badge, mini, setMini, mobOpen, setMobOpen }) {
  const nav = useNav();
  const ws = useMemo(() => workspacesFor(apps), [apps]);
  const isHome = nav.path.length === 0 && !nav.q.get('apps');
  const closeMob = () => setMobOpen(false);

  return (
    <>
      {mobOpen && <div className="mob-drawer-backdrop" onClick={closeMob} aria-hidden="true" />}
      <aside className={`rail ${mobOpen ? 'mob-open' : ''}`} aria-label="Main navigation">
        <div className="rail-head">
          <Link href="/" className="brand" aria-label="G-TEC HRMS home" onClick={closeMob}>
            <span className="brand-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png?v=2" alt="G-TEC Education" />
            </span>
            <span>G-TEC HRMS</span>
          </Link>
          <button
            className="rail-collapse-btn"
            aria-label={mini ? 'Expand sidebar' : 'Collapse sidebar'}
            title={mini ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setMini(!mini)}
          >
            <Icon name="sidebar" size={14} />
          </button>
        </div>

        <nav className="rail-scroll" aria-label="Workspaces and apps">
          {mini && (
            <button className="rail-expand-btn" onClick={() => setMini(false)} title="Expand sidebar" aria-label="Expand sidebar">
              <Icon name="chev" size={16} />
            </button>
          )}
          <Link href="/" className={`rail-item ${isHome ? 'on' : ''}`} title="Dashboard" aria-current={isHome ? 'page' : undefined} onClick={closeMob}>
            <span className="rail-ico"><Icon name="home" size={17} /></span>
            <span className="rail-label grow">Dashboard</span>
          </Link>

          {ws.map(w => (
            <div key={w.key}>
              <div className="rail-group-title">{w.label}</div>
              {w.apps.map(a => {
                const active = app?.key === a.key;
                const count = badge?.[a.key] || 0;
                const primaryMenus = a.menus.filter(m => !m.group).slice(0, 6);
                return (
                  <div key={a.key}>
                    <Link
                      href={appHref(a)}
                      className={`rail-item ${active ? 'on' : ''}`}
                      title={a.label}
                      aria-current={active ? 'true' : undefined}
                      onClick={closeMob}
                    >
                      <span className="rail-ico" style={active ? { color: a.color } : undefined}>
                        <Icon name={a.icon} size={17} />
                      </span>
                      <span className="rail-label grow ellipsis">{a.label}</span>
                      {count > 0 && <span className="badge" aria-label={`${count} pending`}>{count}</span>}
                    </Link>
                    {active && !mini && primaryMenus.length > 1 && (
                      <div className="rail-sub">
                        {primaryMenus.map(m => (
                          <Link
                            key={m.key}
                            href={`/a/${a.key}/${m.key}`}
                            className={menu?.key === m.key ? 'active' : ''}
                            onClick={closeMob}
                          >
                            <span className="ellipsis">{m.label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

const THEMES = [
  { key: 'blue', label: 'G-TEC Blue', short: 'Blue', desc: 'Navy & sapphire', color: '#1A6EE8', grad: 'linear-gradient(135deg, #06254A 0%, #1A6EE8 100%)', soft: '#EAF2FE' },
  { key: 'ruby', label: 'Ruby Red', short: 'Ruby', desc: 'Crimson & rose', color: '#D91E48', grad: 'linear-gradient(135deg, #881337 0%, #E11D48 100%)', soft: '#FFF1F3' },
  { key: 'emerald', label: 'Emerald Green', short: 'Emerald', desc: 'Forest & mint', color: '#059669', grad: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)', soft: '#ECFDF5' },
];

function TopBar({ apps, app, home, reloadHome, openPalette, setDialog, onOpenMobMenu, theme, setTheme }) {
  const { me, meta, toast } = useApp();
  const nav = useNav();
  const ws = useMemo(() => workspacesFor(apps), [apps]);
  const signOut = async () => { await supabase().auth.signOut(); location.href = '/login'; };
  const activeTheme = THEMES.find(t => t.key === theme) || THEMES[0];

  return (
    <header className="topbar">
      <button className="btn ghost icon tb-mob-menu" aria-label="Open navigation menu" onClick={onOpenMobMenu}>
        <Icon name="menu" size={20} />
      </button>
      <Link href="/" className="tb-brand-mob" aria-label="G-TEC HRMS home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png?v=2" alt="" width="24" height="26" style={{ objectFit: 'contain', display: 'block' }} />
        <span>G-TEC HRMS</span>
      </Link>

      <div className="tb-context">
        <button className="tb-search" aria-label="Search everything (Ctrl+K)" onClick={openPalette}>
          <Icon name="search" size={16} />
          <span>Search…</span>
          <kbd>Ctrl K</kbd>
        </button>
        {nav.path.length > 0 && (
          <button className="tb-circle" style={{ width: 38, height: 38 }} aria-label="Back" title="Back" onClick={() => (window.history.length > 1 ? nav.back() : nav.go('/'))}>
            <Icon name="left" size={16} />
          </button>
        )}
        <nav className="ws-pills" aria-label="Quick workspaces">
          <Link href="/" className={`ws-pill ${nav.path.length === 0 && !nav.q.get('apps') ? 'on' : ''}`}>Dashboard</Link>
          {ws.map(w => {
            const active = app && w.apps.some(a => a.key === app.key);
            return (
              <Link key={w.key} href={appHref(w.apps[0])} className={`ws-pill ${active ? 'on' : ''}`}>
                {w.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <Pop label="Change theme" width={304} button={<Icon name="palette" size={18} />}>
        {close => (
          <>
            <div className="pop-head">
              <span className="row gap8"><Icon name="palette" size={15} style={{ color: activeTheme.color }} />Themes</span>
              <span className="muted" style={{ fontSize: 11.5, fontWeight: 500 }}>Color palette</span>
            </div>
            <div className="theme-cards">
              {THEMES.map(t => {
                const on = theme === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    className={`theme-card ${on ? 'on' : ''}`}
                    style={{ '--tc': t.color, '--ts': t.soft }}
                    onClick={() => { setTheme(t.key); close(); }}
                  >
                    <span className="theme-prev" aria-hidden="true">
                      <span className="theme-prev-rail">
                        <i style={{ background: t.color }} />
                        <i />
                        <i />
                      </span>
                      <span className="theme-prev-main">
                        <span className="theme-prev-hero" style={{ background: t.grad }} />
                        <span className="theme-prev-row">
                          <i />
                          <i />
                        </span>
                      </span>
                      {on && (
                        <span className="theme-prev-chk">
                          <Icon name="check" size={11} />
                        </span>
                      )}
                    </span>
                    <span className="theme-card-name">{t.short}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Pop>
      <Pop label="Notifications" badge={home?.unread} button={<Icon name="mail" size={18} />}>
        {() => <Notifications onRead={reloadHome} />}
      </Pop>
      <Pop label="My activities" badge={home?.activities} button={<Icon name="bell" size={18} />}>
        {() => <Activities />}
      </Pop>

      <Pop
        label="Account menu"
        width={260}
        className="tb-profile"
        button={
          <>
            <Avatar name={me.name} size={36} />
            <span className="tb-profile-meta">
              <b>{me.name}</b>
              <small>{me.login}</small>
            </span>
          </>
        }
      >
        <div style={{ padding: 6 }}>
          <div className="pad" style={{ borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
            <div className="b">{me.name}</div>
            <div className="muted" style={{ fontSize: 12.5 }}>{me.login}</div>
            {me.roles?.length > 0 && (
              <div className="row wrap gap4" style={{ marginTop: 6 }}>
                {me.roles.slice(0, 3).map(r => <Chip key={r} tone="info">{meta.roles?.[r] || r}</Chip>)}
              </div>
            )}
          </div>
          {me.employee && <Link href={`/r/employee/${me.employee}`}><Icon name="user" size={16} />My profile</Link>}
          <button className="item" onClick={() => setDialog(<Preferences me={me} toast={toast} onClose={() => setDialog(null)} />)}>
            <Icon name="bell" size={16} />Preferences
          </button>
          <button
            className="item"
            onClick={() => setDialog(
              <Dialog title="Keyboard shortcuts" onClose={() => setDialog(null)}>
                <table className="list">
                  <tbody>{SHORTCUTS.map(([k, d]) => <tr key={k}><td><kbd>{k}</kbd></td><td style={{ whiteSpace: 'normal' }}>{d}</td></tr>)}</tbody>
                </table>
              </Dialog>
            )}
          >
            <Icon name="help" size={16} />Shortcuts
          </button>
          <button className="item" onClick={signOut}><Icon name="out" size={16} />Sign out</button>
        </div>
      </Pop>
    </header>
  );
}

function MenuGroup({ label, items, app, menu }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, setOpen);
  const active = items.some(z => z.key === menu?.key);
  return (
    <span ref={ref} className="menu-group">
      <button type="button" className={`menu ${active ? 'active' : ''}`} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(o => !o)}>
        {label} <Icon name="down" size={14} />
      </button>
      {open && (
        <div className="pop" role="menu">
          {items.map(m => (
            <Link key={m.key} href={`/a/${app.key}/${m.key}`} role="menuitem" className={menu?.key === m.key ? 'on' : ''} onClick={() => setOpen(false)}>
              {m.label}
            </Link>
          ))}
        </div>
      )}
    </span>
  );
}

function SubNav({ app, menu }) {
  const groups = {};
  const flat = [];
  for (const m of app.menus) m.group ? (groups[m.group] ||= []).push(m) : flat.push(m);
  if (flat.length <= 1 && !Object.keys(groups).length) return null;
  return (
    <div className="subnav">
      {flat.map(m => (
        <Link key={m.key} href={`/a/${app.key}/${m.key}`} className={`menu ${menu?.key === m.key ? 'active' : ''}`} aria-current={menu?.key === m.key ? 'page' : undefined}>
          {m.label}
        </Link>
      ))}
      {Object.entries(groups).map(([g, ms]) => (
        <MenuGroup key={g} label={g} items={ms} app={app} menu={menu} />
      ))}
    </div>
  );
}

function Home({ apps, home }) {
  const { me } = useApp();
  const nav = useNav();
  const [q, setQ] = useState('');
  const ws = workspacesFor(apps.filter(a => !q || a.label.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="content">
      <div className="page home-page">
        {me.employee && !nav.q.get('apps') && <EssHome />}
        <section className="panel launcher" aria-labelledby="apps-h">
          <div className="panel-head launcher-head">
            <h2 id="apps-h">All modules</h2>
            <div className="launcher-search">
              <Icon name="search" size={16} />
              <input className="input launcher-find" placeholder="Filter modules…" aria-label="Find an app" value={q} onChange={e => setQ(e.target.value)} />
            </div>
          </div>
          <div className="launcher-grid">
            {ws.map(w => (
              <div key={w.key} className="launcher-col">
                <h3>{w.label}</h3>
                {w.apps.map(a => <AppRow key={a.key} a={a} badge={home?.badge} />)}
              </div>
            ))}
            {!ws.length && <p className="muted">No module called &ldquo;{q}&rdquo;.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function App() {
  const nav = useNav();
  const { data, error } = useLoad(() => api('me'), []);
  const home = useLoad(() => api('x/home', { method: 'POST', body: {} }), [nav.path.join('/')]);
  const [toasts, setToasts] = useState([]);
  const [asking, setAsking] = useState(null);
  const [palette, setPalette] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [mini, setMini] = useState(() => { try { return localStorage.getItem('hrms:rail') === '1'; } catch { return false; } });
  const [theme, setThemeState] = useState('blue');
  const [mobOpen, setMobOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('hrms:theme');
      if (saved && ['blue', 'ruby', 'emerald'].includes(saved)) {
        setThemeState(saved);
        if (saved === 'blue') delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = saved;
      }
    } catch { /* ignore */ }
  }, []);

  const setTheme = useCallback(t => {
    setThemeState(t);
    try { localStorage.setItem('hrms:theme', t); } catch { /* ignore */ }
    if (t === 'blue') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  }, []);

  const toggleMini = useCallback(v => {
    setMini(v);
    try { localStorage.setItem('hrms:rail', v ? '1' : '0'); } catch { /* ignore */ }
  }, []);

  const toast = useCallback((msg, opt = {}) => {
    const id = Math.random();
    setToasts(t => [...t, { id, msg, ...opt }]);
    setTimeout(() => setToasts(t => t.filter(z => z.id !== id)), opt.error ? 7000 : 4000);
  }, []);
  const ask = useCallback(a => new Promise(resolve => setAsking({ a, resolve })), []);
  const apps = useMemo(() => (data ? appsFor(data.user, data.can, data.meta) : []), [data]);

  const userId = data?.user.id;
  useEffect(() => {
    if (!userId) return;
    setQueueUser(userId);
    const f = () => flushOffline().then(({ sent, kept, refused }) => {
      if (sent) toast(`${sent} item${sent > 1 ? 's' : ''} captured offline ${sent > 1 ? 'were' : 'was'} synced`);
      if (kept) toast(`${kept} item${kept > 1 ? 's' : ''} captured offline could not be sent yet. Reload the page later to try again.`, { error: true });
      for (const r of refused) toast(`Your offline check-in${r.at ? ` from ${fdt(r.at)}` : ''} was not accepted: ${r.error}. Ask for an attendance correction.`, { error: true });
    });
    f();
    window.addEventListener('online', f);
    return () => window.removeEventListener('online', f);
  }, [toast, userId]);

  useEffect(() => {
    const k = e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
      else if (e.key === '/' && !typing) { e.preventDefault(); document.getElementById('hrms-search')?.focus(); }
      else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); document.getElementById('hrms-new')?.click(); }
      else if (e.key === '?' && e.shiftKey && !typing) setDialog(<Dialog title="Keyboard shortcuts" onClose={() => setDialog(null)}><table className="list"><tbody>{SHORTCUTS.map(([s, d]) => <tr key={s}><td><kbd>{s}</kbd></td><td style={{ whiteSpace: 'normal' }}>{d}</td></tr>)}</tbody></table></Dialog>);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  if (error) return <div className="content"><ErrorBanner error={error} retry={() => location.reload()} /></div>;
  if (!data) return <div className="content"><div className="card pad"><Skeleton rows={8} /></div></div>;

  const me = data.user;
  const [a, b, c] = nav.path;
  let app, menu, body;

  if (a === 'a') {
    ({ app, menu } = findMenu(apps, b, c));
    if (!app || !menu) body = <div className="content"><div className="card empty"><h3>This page is not available to you</h3><Link className="btn primary" href="/">Back to home</Link></div></div>;
    else if (menu.screen) { const [name, arg] = menu.screen.split(':'); const S = SCREENS[name]; body = S ? <S arg={arg} app={app} menu={menu} key={menu.screen} /> : null; }
    else body = <Action app={app} menu={menu} key={`${app.key}/${menu.key}`} panel={menu.panel ? <EmployeePanel /> : null} />;
  } else if (a === 'r') {
    ({ app, menu } = (() => { for (const ap of apps) for (const m of ap.menus) if (m.model === b) return { app: ap, menu: m }; return {}; })());
    body = b === 'payroll_run' && c !== 'new' ? <SCREENS.payrollrun id={c} key={c} /> : data.meta.models[b] ? <RecordPage model={b} id={c} key={`${b}/${c}`} /> : null;
  } else if (a === 'payslip') {
    app = apps.find(z => z.key === 'payroll');
    body = <SCREENS.payslip id={b} />;
  } else if (a === 'kiosk') {
    body = <SCREENS.kiosk />;
  } else {
    body = <Home apps={apps} home={home.data} />;
  }

  const ctx = { me, meta: data.meta, can: data.can, apps, toast, ask, home: home.data, reloadHome: home.reload };
  const tab = (href, icon, label, n) => (
    <Link href={href} className={(href.includes('?') ? nav.href === href : nav.href.split('?')[0] === href && !nav.q.get('apps')) ? 'on' : ''}>
      <Icon name={icon} size={20} />
      <span>{label}</span>
      {n > 0 && <span className="badge">{n}</span>}
    </Link>
  );

  return (
    <AppCtx.Provider value={ctx}>
      <div className={`app-shell ${mini ? 'rail-mini' : ''}`}>
        <a href="#main" className="sr">Skip to content</a>
        <LeftRail apps={apps} app={app} menu={menu} badge={home.data?.badge} mini={mini} setMini={toggleMini} mobOpen={mobOpen} setMobOpen={setMobOpen} />
        <div className="main-col">
          <TopBar apps={apps} app={app} home={home.data} reloadHome={home.reload} setDialog={setDialog} openPalette={() => setPalette(true)} onOpenMobMenu={() => setMobOpen(true)} theme={theme} setTheme={setTheme} />
          {app && <SubNav app={app} menu={menu} />}
          <main id="main" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{body}</main>
        </div>
        <nav className="tabbar" aria-label="Main">
          {tab('/', 'home', 'Home')}
          {tab('/a/attendance/day', 'clock', 'Attendance')}
          {tab('/a/timeoff/mine', 'plane', 'Leave')}
          {tab('/a/approvals/inbox', 'check', 'Approvals', home.data?.badge?.approvals)}
          {tab('/?apps=1', 'menu', 'More')}
        </nav>
        {palette && <Palette apps={apps} onClose={() => setPalette(false)} />}
        {dialog}
        {asking && <AskDialog ask={asking.a} done={v => { asking.resolve(v); setAsking(null); }} />}
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className={`toast ${t.error ? 'error' : ''}`}>
              <span className="grow">{t.msg}</span>
              {t.link && <Link href={t.link} style={{ color: '#9FD0FF', fontWeight: 700 }}>{t.linkLabel || 'Open'}</Link>}
              {t.undo && <button onClick={() => { t.undo(); setToasts(z => z.filter(q => q.id !== t.id)); }}>Undo</button>}
            </div>
          ))}
        </div>
      </div>
    </AppCtx.Provider>
  );
}
