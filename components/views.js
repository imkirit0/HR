'use client';
// Generic views over any model (PRD 7.3, 7.4): control panel, search with facets / filters / group-by /
// favourites, and the list, kanban, calendar, pivot, graph and activity views. Search state lives in the URL.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { api, x, useLoad, useApp, useNav, Icon, Avatar, Chip, StateChip, Tag, Stars, Skeleton, Empty, ErrorBanner, Dialog, Input, Select, Value, downloadCsv, fdate, inr, title, tone, today, addDays, pad } from './core';

const COMPUTED = {
  _online: 'Status', _events: 'Events today', _wage_share: 'Wage share %', _wage_ok: 'Meets wage rule',
  _actual: 'Actual', _variance: 'Remaining', _pct: 'Used %', _progress: 'Progress %', _docs: 'Documents',
  _overdue: 'Overdue tasks', _new: 'New applications', _filled: 'Filled', _total: 'Appraisals',
  _self_done: 'Self done', _manager_done: 'Manager done', _done: 'Completed', _sla: 'SLA',
};
const VIEW_ICON = { kanban: 'kanban', list: 'list', calendar: 'calendar', pivot: 'pivot', graph: 'graph', activity: 'activity' };
const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
export const groupLabel = (m, field, r) => {
  const f = m.fields[field];
  const v = field === 'state' ? r.state : r[field];
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return 'Not set';
  return f?.type === 'm2o' ? r._n[field] : f?.type === 'date' ? fdate(v) : Array.isArray(v) ? v.join(', ') : field === 'state' ? m.stateLabels?.[v] || title(v) : f?.type === 'bool' ? (v ? 'Yes' : 'No') : title(v);
};
export const rememberList = (label, href, ids) => {
  try { sessionStorage.setItem('hrms:list', JSON.stringify({ label, href, ids })); } catch { /* private mode */ }
};

function Cell({ m, col, r }) {
  if (col === 'state') return <StateChip model={m.name} state={r.state} />;
  if (col[0] === '_') {
    const v = r[col];
    if (col === '_online') return <Chip tone={v ? 'success' : 'danger'}>{v ? 'Online' : 'Offline'}</Chip>;
    if (col === '_wage_ok') return <Chip tone={v ? 'success' : 'danger'}>{v ? 'Yes' : 'Below 50%'}</Chip>;
    if (col === '_sla') return <Chip tone={{ overdue: 'danger', today: 'warning', ok: 'success' }[v] || ''}>{title(v)}</Chip>;
    if (col === '_actual' || col === '_variance') return <span className="num" style={v < 0 ? { color: 'var(--danger-text)' } : null}>{inr(v)}</span>;
    if (col === '_pct' || col === '_progress') {
      return (
        <span className="row">
          <span className="meter" style={{ width: 72 }}>
            <i style={{ width: `${Math.min(100, v)}%`, background: col === '_pct' && v >= 100 ? 'var(--danger)' : col === '_pct' && v >= 80 ? 'var(--warning)' : undefined }} />
          </span>
          <span className="num">{v}%</span>
        </span>
      );
    }
    if (col === '_overdue') return v ? <Chip tone="danger">{v}</Chip> : <span className="muted">0</span>;
    return <span className="num">{v ?? '-'}</span>;
  }
  const f = m.fields[col];
  if (!f) return null;
  if (col === 'flags' && r.flags?.length) return <span className="row gap4">{r.flags.map(t => <Chip key={t} tone="danger">{title(t)}</Chip>)}</span>;
  if (col === 'rating') return <Stars n={r.rating} />;
  if (col === 'priority') return <Chip tone={{ high: 'danger', normal: 'info' }[r.priority] || ''}>{title(r.priority)}</Chip>;
  return <Value f={f} rec={r} />;
}

// ---------- search bar ----------
function SearchBar({ menu, m, st, setQ }) {
  const { toast } = useApp();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [favs, setFavs] = useState(null);
  const [cf, setCf] = useState(null);
  const wrapRef = useRef();
  const menuId = `${menu.appKey}/${menu.key}`;

  useEffect(() => {
    if (open && !favs) x('favourites', { menu: menuId }).then(setFavs).catch(() => setFavs([]));
  }, [open]); // eslint-disable-line

  useEffect(() => {
    if (!open) return;
    const h = e => !wrapRef.current?.contains(e.target) && setOpen(false);
    const k = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open]);

  const searchable = ['name', ...(menu.groups || []), ...(menu.cols || [])]
    .filter((k, i, a) => a.indexOf(k) === i && m.fields[k] && ['char', 'm2o', 'tags', 'sel'].includes(m.fields[k].type))
    .slice(0, 6);
  const addFacet = field => { setQ({ fac: JSON.stringify([...st.fac, [field, text]]) }); setText(''); };
  const toggleF = k => setQ({ f: (st.f.includes(k) ? st.f.filter(z => z !== k) : [...st.f, k]).join(',') });

  const chips = [
    ...st.f.map(k => ({ k: 'f' + k, label: k === 'archived' ? 'Archived' : menu.filters?.find(z => z.key === k)?.label || k, off: () => toggleF(k) })),
    ...st.fac.map(([f, v], i) => ({ k: 'fac' + i, label: `${m.fields[f]?.label || 'Search'}: ${v}`, off: () => setQ({ fac: JSON.stringify(st.fac.filter((_, j) => j !== i)) }) })),
    ...st.cf.map(([f, op, v], i) => ({ k: 'cf' + i, label: `${m.fields[f]?.label || title(f)} ${op} ${v}`, off: () => setQ({ cf: JSON.stringify(st.cf.filter((_, j) => j !== i)) }) })),
    ...(st.g ? [{ k: 'g', label: `Group: ${st.g === 'state' ? 'Status' : m.fields[st.g]?.label}`, off: () => setQ({ g: null }), group: true }] : []),
  ];

  return (
    <div className="search" role="search" ref={wrapRef}>
      <Icon name="search" size={16} style={{ color: 'var(--muted)' }} />
      {chips.map(c => (
        <span className="facet" key={c.k}>
          {c.label}
          <button onClick={c.off} aria-label={`Remove ${c.label}`}>×</button>
        </span>
      ))}
      <input
        id="hrms-search"
        aria-label="Search"
        placeholder="Search or filter…"
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && text.trim()) addFacet(searchable[0] || 'name');
          if (e.key === 'Backspace' && !text && chips.length) chips.at(-1).off();
        }}
      />
      <button
        className="btn ghost sm icon toggle"
        aria-label="Filters, group by and favourites"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <Icon name="filter" size={15} />
      </button>

      {text.trim() && (
        <div className="pop" style={{ left: 0, top: 'calc(100% + 6px)', minWidth: 320 }}>
          {searchable.map(k => (
            <button key={k} className="item" onClick={() => addFacet(k)}>
              Search <b>{m.fields[k].label}</b> for: {text}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="pop search-menu">
          <div>
            <h5>Filters</h5>
            {(menu.filters || []).map(z => (
              <button key={z.key} className={`item ${st.f.includes(z.key) ? 'on' : ''}`} onClick={() => toggleF(z.key)}>
                {st.f.includes(z.key) && <Icon name="check" size={14} />}
                {z.label}
              </button>
            ))}
            <button className={`item ${st.f.includes('archived') ? 'on' : ''}`} onClick={() => toggleF('archived')}>
              {st.f.includes('archived') && <Icon name="check" size={14} />}
              Archived
            </button>
            <button className="item" onClick={() => setCf({ field: Object.keys(m.fields)[0], op: '=', value: '' })}>
              <Icon name="plus" size={14} />
              Custom filter
            </button>
          </div>
          <div>
            <h5>Group by</h5>
            {[...(menu.groups || []), ...(m.states ? ['state'] : [])].filter((k, i, a) => a.indexOf(k) === i).map(k => (
              <button key={k} className={`item ${st.g === k ? 'on' : ''}`} onClick={() => setQ({ g: st.g === k ? null : k })}>
                {st.g === k && <Icon name="check" size={14} />}
                {k === 'state' ? 'Status' : m.fields[k]?.label}
              </button>
            ))}
          </div>
          <div>
            <h5>Favourites</h5>
            {(favs || []).map(fv => (
              <span className="row" key={fv.id}>
                <button className="item" onClick={() => { setQ({ v: null, f: null, fac: null, cf: null, g: null, ...fv.state }); setOpen(false); }}>
                  <Icon name="star" size={14} />
                  {fv.name}
                  {fv.shared && <span className="muted" style={{ fontSize: 12 }}>shared</span>}
                </button>
                <button
                  className="btn ghost sm icon"
                  aria-label={`Delete ${fv.name}`}
                  onClick={() => x('deleteFavourite', { id: fv.id }).then(() => setFavs(favs.filter(z => z.id !== fv.id))).catch(e => toast(e.message, { error: true }))}
                >
                  <Icon name="x" size={14} />
                </button>
              </span>
            ))}
            <SaveFav
              onSave={(name, shared) =>
                x('saveFavourite', { menu: menuId, name, shared, state: { v: st.v, f: st.f.join(','), fac: JSON.stringify(st.fac), cf: JSON.stringify(st.cf), g: st.g } })
                  .then(fv => { setFavs([...(favs || []), fv]); toast('Search saved to favourites'); })
                  .catch(e => toast(e.message, { error: true }))
              }
            />
          </div>
        </div>
      )}

      {cf && (
        <Dialog
          title="Add custom filter"
          onClose={() => setCf(null)}
          footer={
            <>
              <button className="btn" onClick={() => setCf(null)}>Cancel</button>
              <button className="btn primary" onClick={() => { setQ({ cf: JSON.stringify([...st.cf, [cf.field, cf.op, cf.value]]) }); setCf(null); }}>Add filter</button>
            </>
          }
        >
          <div className="stack">
            <div>
              <label className="lbl">Field</label>
              <Select value={cf.field} aria-label="Field" onChange={e => setCf({ ...cf, field: e.target.value })}>
                {Object.values(m.fields).filter(f => !['json', 'file'].includes(f.type)).map(f => <option key={f.name} value={f.name}>{f.label}</option>)}
              </Select>
            </div>
            <div>
              <label className="lbl">Condition</label>
              <Select value={cf.op} aria-label="Condition" onChange={e => setCf({ ...cf, op: e.target.value })}>
                {[['=', 'is'], ['!=', 'is not'], ['like', 'contains'], ['>=', 'is at least'], ['<=', 'is at most'], ['set', 'is set (true / false)']].map(([o, l]) => <option key={o} value={o}>{l}</option>)}
              </Select>
            </div>
            <div>
              <label className="lbl">Value</label>
              <input className="input" value={cf.value} onChange={e => setCf({ ...cf, value: e.target.value })} placeholder={m.fields[cf.field]?.type === 'date' ? 'YYYY-MM-DD' : ''} />
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function SaveFav({ onSave }) {
  const [n, setN] = useState('');
  const [sh, setSh] = useState(false);
  return (
    <div className="pad stack gap4" style={{ padding: '8px 6px' }}>
      <input className="input" placeholder="Save current search as…" value={n} onChange={e => setN(e.target.value)} aria-label="Favourite name" />
      <label className="row" style={{ fontSize: 12.5 }}>
        <input type="checkbox" className="check" checked={sh} onChange={e => setSh(e.target.checked)} />
        Share with everyone
      </label>
      <button className="btn sm" disabled={!n.trim()} onClick={() => { onSave(n, sh); setN(''); }}>Save</button>
    </div>
  );
}

function pageNums(cur, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const s = new Set([1, total, cur - 1, cur, cur + 1].filter(n => n >= 1 && n <= total));
  const sorted = [...s].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('…');
    out.push(sorted[i]);
  }
  return out;
}

function Pager({ page, totalPages, total, start, end, onPage }) {
  if (!total) return null;
  const nums = pageNums(page, totalPages);
  return (
    <nav className="pager" aria-label="Pagination">
      <span className="muted num" style={{ fontSize: 13 }}>
        Showing <b>{start + 1}–{end}</b> of <b>{total}</b>
      </span>
      <div className="pager-mid">
        <button type="button" className="btn sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <Icon name="left" size={14} />Prev
        </button>
        <div className="pager-nums">
          {nums.map((n, idx) =>
            n === '…' ? <span key={`e${idx}`} className="pager-ell">…</span>
            : <button key={n} type="button" className={`pager-num num ${n === page ? 'on' : ''}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>
          )}
        </div>
        <button type="button" className="btn sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
          Next<Icon name="chev" size={14} />
        </button>
      </div>
    </nav>
  );
}

// ---------- the action: control panel + active view ----------
export function Action({ app, menu, panel, extraActions }) {
  const { meta, can, toast, ask } = useApp();
  const nav = useNav();
  const m = meta.models[menu.model];
  menu.appKey = app.key;
  const views = menu.views || ['list'];
  const pkey = `hrms:view:v2:${app.key}/${menu.key}`;
  const [pref] = useState(() => { try { return JSON.parse(localStorage.getItem(pkey) || '{}'); } catch { return {}; } });
  const q = nav.q;
  const hasQ = [...q.keys()].length > 0;
  const rawF = q.get('f');
  const rawG = q.get('g');
  const curV = views.includes(q.get('v')) ? q.get('v') : views.includes(pref.v) ? pref.v : views[0];
  const curLy = ['grid', 'compact'].includes(q.get('ly')) ? q.get('ly') : ['grid', 'compact'].includes(pref.ly) ? pref.ly : 'grid';
  const st = {
    v: curV,
    f: rawF === '-' ? [] : (rawF ?? (hasQ ? '' : menu.defaults?.f || '')).split(',').filter(Boolean),
    fac: parse(q.get('fac'), []),
    cf: parse(q.get('cf'), []),
    g: rawG === '-' ? null : (rawG ?? (hasQ ? null : menu.defaults?.g || null)),
    o: q.get('o') || menu.order || 'id desc',
    d: q.get('d'),
    l: q.get('l'),
    ly: curLy,
    ps: curV === 'kanban' ? (curLy === 'compact' ? 12 : 9) : 20,
    p: Math.max(1, Number(q.get('p')) || 1),
  };
  const setQ = patch => {
    const p = { ...patch };
    if ('f' in p && !p.f && menu.defaults?.f) p.f = '-';
    if ('g' in p && !p.g && menu.defaults?.g) p.g = '-';
    if (!('p' in p)) p.p = null;
    const nextPref = { ...pref };
    if (p.v) nextPref.v = p.v;
    if (p.ly) nextPref.ly = p.ly;
    if (p.v || p.ly) try { localStorage.setItem(pkey, JSON.stringify(nextPref)); } catch { /* ignore */ }
    nav.setQ(p);
  };
  const domain = useMemo(() => {
    const d = [];
    if (menu.base && !(menu.baseUnless || []).some(k => st.f.includes(k)) && !st.f.includes('archived')) d.push(...menu.base);
    for (const k of st.f) d.push(...(menu.filters?.find(z => z.key === k)?.domain || []));
    const by = {};
    for (const [f, v] of st.fac) (by[f] ||= []).push(v);
    for (const [f, vs] of Object.entries(by)) d.push([f, 'like', vs]);
    for (const [f, op, v] of st.cf) d.push([f, op, op === 'set' ? !/^(false|no|0)$/i.test(v) : m.fields[f] && ['int', 'num', 'money', 'm2o'].includes(m.fields[f].type) && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v]);
    if (st.d) d.push(['department', '=', Number(st.d)]);
    if (st.l) d.push(['location', '=', Number(st.l)]);
    return d;
  }, [q.toString()]); // eslint-disable-line

  const { data, error, loading, reload } = useLoad(() => api(`r/${menu.model}`, { query: { domain, order: st.o, archived: st.f.includes('archived') ? 1 : null, limit: 1000 } }), [menu.model, JSON.stringify(domain), st.o]);
  const rows = data?.rows || [];
  const paginated = !menu.stage && ['list', 'kanban'].includes(st.v);
  const totalPages = paginated ? Math.max(1, Math.ceil(rows.length / st.ps)) : 1;
  const page = Math.min(st.p, totalPages);
  const start = paginated ? (page - 1) * st.ps : 0;
  const end = paginated ? Math.min(rows.length, start + st.ps) : rows.length;
  const viewRows = paginated ? rows.slice(start, end) : rows;
  const goPage = n => {
    setQ({ p: n > 1 ? n : null });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [sel, setSel] = useState([]);
  const [exp, setExp] = useState(false);

  useEffect(() => setSel([]), [q.toString(), menu.key]);
  useEffect(() => { if (data) rememberList(menu.label, nav.href, rows.map(r => r.id)); }, [data]); // eslint-disable-line

  const open = r => (menu.open ? menu.open(r) : `/r/${menu.model}/${r.id}`);
  const canNew = can[menu.model] && !menu.readonly;
  const newHref = `/r/${menu.model}/new${st.cf.length || menu.base ? `?d=${encodeURIComponent(JSON.stringify(Object.fromEntries([...(menu.base || []), ...st.cf].filter(z => z[1] === '=' && !String(z[2]).startsWith('$')).map(z => [z[0], z[2]]))))}` : ''}`;

  const bulk = async (op, values) => {
    try {
      const r = await api('bulk', { method: 'POST', body: { model: menu.model, ids: sel, op, values } });
      toast(`${r.done} record${r.done === 1 ? '' : 's'} updated`);
      setSel([]);
      reload();
    } catch (e) { toast(e.message, { error: true }); }
  };
  const bulkEdit = async () => {
    const fields = Object.values(m.fields).filter(f => !f.readonly && !f.mask && ['char', 'sel', 'm2o', 'date', 'bool', 'tags', 'int', 'num'].includes(f.type));
    const pick = await ask({ title: `Edit a field on ${sel.length} records`, fields: [{ name: 'field', label: 'Field', type: 'sel', options: fields.map(f => f.name), labels: Object.fromEntries(fields.map(f => [f.name, f.label])), required: true }], ok: 'Next' });
    if (!pick) return;
    const f = m.fields[pick.field];
    const val = await ask({ title: `Set ${f.label} on ${sel.length} records`, fields: [{ ...f, name: 'value' }], ok: 'Apply' });
    if (val) bulk('write', { [f.name]: val.value ?? null });
  };

  const body = error ? <div className="pad"><ErrorBanner error={error} retry={reload} /></div>
    : loading && !data ? <Skeleton rows={8} h={st.v === 'list' ? 30 : 62} />
    : !rows.length && st.v !== 'calendar' ? (
      <div className="card">
        <Empty icon={app.icon} title={st.f.length || st.fac.length || st.cf.length ? 'Nothing matches this search' : `No ${m.label.toLowerCase()} records yet`}>
          {canNew && <Link className="btn primary" href={newHref}>New {m.label.toLowerCase()}</Link>}
          {menu.model === 'leave_type' && <span>Create one or import your policy.</span>}
        </Empty>
      </div>
    ) : st.v === 'kanban' ? <Kanban {...{ menu, m, rows: viewRows, st, open, reload }} />
    : st.v === 'calendar' ? <Calendar {...{ menu, m, rows, open, newHref, canNew }} />
    : st.v === 'pivot' ? <Pivot {...{ menu, m, rows, st, setQ }} />
    : st.v === 'graph' ? <Graph {...{ menu, m, rows, st, setQ }} />
    : st.v === 'activity' ? <ActivityBoard model={menu.model} />
    : <List {...{ menu, m, rows: viewRows, st, setQ, sel, setSel, open }} />;

  return (
    <>
      <div className="cpanel">
        <h1 className="crumbs">{menu.label}</h1>
        {canNew && <Link className="btn primary" href={newHref} id="hrms-new"><Icon name="plus" size={16} />New</Link>}
        {sel.length > 0 ? (
          <>
            <Chip tone="navy">{sel.length} selected</Chip>
            {can[menu.model] && (
              <>
                <button className="btn sm" onClick={bulkEdit}>Edit a field</button>
                <button
                  className="btn sm danger"
                  onClick={async () => (await ask({ title: `Archive ${sel.length} record${sel.length > 1 ? 's' : ''}?`, text: 'Archived records leave the default views and stay searchable with the Archived filter.', danger: true, ok: 'Archive' })) && bulk('archive')}
                >
                  Archive
                </button>
              </>
            )}
            <button className="btn sm" onClick={() => setExp(true)}>Export</button>
          </>
        ) : (
          <>
            {extraActions}
            <details style={{ position: 'relative' }} onClick={e => e.target.closest('a,button.item') && e.currentTarget.removeAttribute('open')}>
              <summary className="btn sm icon" aria-label="More actions" title="More actions" style={{ listStyle: 'none' }}><Icon name="dots" size={16} /></summary>
              <div className="pop" style={{ left: 0, top: 38 }}>
                <button className="item" onClick={() => setExp(true)}><Icon name="download" size={16} />Export…</button>
                {canNew && <Link href={`/a/settings/import?model=${menu.model}`}><Icon name="upload" size={16} />Import…</Link>}
                <button className="item" onClick={reload}><Icon name="refresh" size={16} />Refresh</button>
              </div>
            </details>
          </>
        )}
        <SearchBar {...{ menu, m, st, setQ }} />
        <div className="row right" style={{ gap: 6 }}>
          {rows.length > 0 && (
            <span className="muted num nowrap" style={{ fontSize: 13 }}>
              {paginated ? `${start + 1}–${end} of ${rows.length}` : `1–${rows.length} of ${data?.total}`}
            </span>
          )}
          {paginated && totalPages > 1 && (
            <div className="row" style={{ gap: 2 }}>
              <button type="button" className="btn sm icon" aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => goPage(page - 1)}><Icon name="left" size={14} /></button>
              <button type="button" className="btn sm icon" aria-label="Next page" title="Next page" disabled={page >= totalPages} onClick={() => goPage(page + 1)}><Icon name="chev" size={14} /></button>
            </div>
          )}
        </div>
        {!menu.stage && st.v === 'kanban' && (
          <div className="switcher" role="group" aria-label="Card layout">
            <button type="button" title="3-column card grid" aria-label="Card grid layout" className={st.ly === 'grid' ? 'on' : ''} onClick={() => setQ({ ly: 'grid' })}>
              <Icon name="grid" size={15} />
            </button>
            <button type="button" title="Compact directory layout" aria-label="Compact directory layout" className={st.ly === 'compact' ? 'on' : ''} onClick={() => setQ({ ly: 'compact' })}>
              <Icon name="kanban" size={15} />
            </button>
          </div>
        )}
        {views.length > 1 && (
          <div className="switcher" role="tablist" aria-label="View">
            {views.map(v => (
              <button key={v} role="tab" aria-selected={st.v === v} aria-label={`${title(v)} view`} title={`${title(v)} view`} className={st.v === v ? 'on' : ''} onClick={() => setQ({ v })}>
                <Icon name={VIEW_ICON[v]} size={16} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={panel ? 'with-panel' : ''}>
        {panel}
        <div className="content">
          {st.v === 'kanban' || st.v === 'calendar' || error || !rows.length ? body : <div className="card">{body}</div>}
          {paginated && rows.length > 0 && (
            <Pager page={page} totalPages={totalPages} total={rows.length} start={start} end={end} onPage={goPage} />
          )}
        </div>
      </div>
      {exp && <ExportDialog {...{ menu, m, domain, st }} onClose={() => setExp(false)} />}
    </>
  );
}

function ExportDialog({ menu, m, domain, st, onClose }) { // FR-26.6
  const { toast } = useApp();
  const fields = Object.values(m.fields).filter(f => !['json', 'file'].includes(f.type) && f.group !== 'secret');
  const [pick, setPick] = useState(() => (menu.cols || []).filter(c => m.fields[c]));
  const go = async () => {
    try {
      const r = await x('export', { model: menu.model, domain, fields: pick, archived: st.f.includes('archived') });
      downloadCsv(r.name, r.header, r.rows);
      toast(`Exported ${r.rows.length} rows`);
      onClose();
    } catch (e) { toast(e.message, { error: true }); }
  };
  return (
    <Dialog
      title={`Export ${menu.label.toLowerCase()}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={!pick.length} onClick={go}>Export CSV</button>
        </>
      }
    >
      <p className="muted" style={{ marginTop: 0 }}>Only fields you are allowed to see are included. Exports are recorded in the audit log.</p>
      <div style={{ columns: 2 }}>
        {fields.map(f => (
          <label key={f.name} className="row" style={{ padding: '4px 0', breakInside: 'avoid' }}>
            <input type="checkbox" className="check" checked={pick.includes(f.name)} onChange={e => setPick(e.target.checked ? [...pick, f.name] : pick.filter(z => z !== f.name))} />
            {f.label}
          </label>
        ))}
      </div>
    </Dialog>
  );
}

// ---------- list ----------
function List({ menu, m, rows, st, setQ, sel, setSel, open }) {
  const nav = useNav();
  const ckey = `hrms:cols:${menu.appKey}/${menu.key}`;
  const [cfg, setCfg] = useState(() => { try { return JSON.parse(localStorage.getItem(ckey) || 'null'); } catch { return null; } });
  const allCols = [...new Set([...(menu.cols || Object.keys(m.fields).slice(0, 6)), ...Object.values(m.fields).filter(f => !['json', 'text', 'file'].includes(f.type) && !f.group).map(f => f.name)])];
  const cols = [...(cfg?.cols || menu.cols || allCols.slice(0, 6)), ...(m.states ? ['state'] : [])];
  const [closed, setClosed] = useState({});
  const [picker, setPicker] = useState(false);

  const save = c => { setCfg(c); try { localStorage.setItem(ckey, JSON.stringify(c)); } catch { /* ignore */ } };
  const label = c => (c === 'state' ? 'Status' : COMPUTED[c] || m.fields[c]?.label || title(c));
  const isNum = c => ['money', 'num', 'int'].includes(m.fields[c]?.type) || ['_actual', '_variance'].includes(c);
  const [ok, od] = st.o.split(' ');
  const sort = c => m.fields[c] && setQ({ o: `${c} ${ok === c && od !== 'desc' ? 'desc' : 'asc'}` });
  const groups = useMemo(() => {
    if (!st.g) return [[null, rows]];
    const g = new Map();
    for (const r of rows) {
      const k = groupLabel(m, st.g, r);
      (g.get(k) || g.set(k, []).get(k)).push(r);
    }
    return [...g.entries()];
  }, [rows, st.g]); // eslint-disable-line
  const sum = rs => (menu.sum ? rs.reduce((s, r) => s + (r[menu.sum] || 0), 0) : null);

  const row = r => (
    <tr key={r.id} className={`rec ${sel.includes(r.id) ? 'sel' : ''}`} onClick={() => nav.go(open(r))}>
      <td onClick={e => e.stopPropagation()} style={{ width: 40 }}>
        <input type="checkbox" className="check" aria-label={`Select ${r._name}`} checked={sel.includes(r.id)} onChange={e => setSel(e.target.checked ? [...sel, r.id] : sel.filter(i => i !== r.id))} />
      </td>
      {cols.map(c => (
        <td key={c} className={isNum(c) ? 'r' : ''}>
          {c === 'name' || (c === cols[0] && !cols.includes('name'))
            ? <Link href={open(r)} className="b" onClick={e => e.stopPropagation()}>{m.fields[c]?.type === 'm2o' ? (r._n?.[c] ?? '-') : <Cell {...{ m, col: c, r }} />}</Link>
            : <Cell {...{ m, col: c, r }} />}
        </td>
      ))}
      <td />
    </tr>
  );

  return (
    <div className="table-wrap" data-density={cfg?.compact ? 'compact' : ''}>
      <table className="list cards">
        <thead>
          <tr>
            <th style={{ width: 40 }}>
              <input type="checkbox" className="check" aria-label="Select all" checked={rows.length > 0 && sel.length === rows.length} onChange={e => setSel(e.target.checked ? rows.map(r => r.id) : [])} />
            </th>
            {cols.map(c => (
              <th key={c} className={isNum(c) ? 'r' : ''} onClick={() => sort(c)} aria-sort={ok === c ? (od === 'desc' ? 'descending' : 'ascending') : undefined}>
                {label(c)}{ok === c ? (od === 'desc' ? ' ↓' : ' ↑') : ''}
              </th>
            ))}
            <th style={{ width: 40, position: 'relative' }}>
              <button className="btn ghost sm icon" aria-label="Choose columns and density" onClick={e => { e.stopPropagation(); setPicker(p => !p); }}>
                <Icon name="dots" size={16} />
              </button>
              {picker && (
                <div className="pop" style={{ right: 4, top: 38, maxHeight: 360, overflow: 'auto' }} onMouseLeave={() => setPicker(false)} onClick={e => e.stopPropagation()}>
                  <label className="item row">
                    <input type="checkbox" className="check" checked={!!cfg?.compact} onChange={e => save({ ...cfg, compact: e.target.checked })} />
                    Compact rows
                  </label>
                  <h5>Columns</h5>
                  {allCols.map(c => (
                    <label key={c} className="item row" style={{ padding: '6px 10px' }}>
                      <input type="checkbox" className="check" checked={cols.includes(c)} onChange={e => save({ ...cfg, cols: e.target.checked ? [...cols.filter(z => z !== 'state'), c] : cols.filter(z => z !== c && z !== 'state') })} />
                      {label(c)}
                    </label>
                  ))}
                </div>
              )}
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([g, rs]) => (
            <FragmentRows key={g ?? 'all'}>
              {g != null && (
                <tr className="grp" onClick={() => setClosed(c => ({ ...c, [g]: !c[g] }))}>
                  <td colSpan={cols.length + 2}>
                    <span className="row">
                      <Icon name={closed[g] ? 'chev' : 'down'} size={14} />
                      {g} <span className="muted">({rs.length})</span>
                      {menu.sum && <span className="right num">{inr(sum(rs))}</span>}
                    </span>
                  </td>
                </tr>
              )}
              {!closed[g] && rs.map(row)}
            </FragmentRows>
          ))}
        </tbody>
        {menu.sum && (
          <tfoot>
            <tr>
              <td />
              <td colSpan={cols.length}>Total {m.fields[menu.sum]?.label.toLowerCase()}: <span className="num">{inr(sum(rows))}</span></td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
const FragmentRows = ({ children }) => <>{children}</>;

// ---------- kanban ----------
function Card({ menu, m, r, open, onRate, compact }) {
  const mod = menu.model;
  const href = open(r);
  if (mod === 'employee') {
    const loc = (r._n?.location || '').toLowerCase();
    const tags = (r.tags || []).filter(t => !loc || !loc.includes(t.toLowerCase()));
    const stTone = { present: 'success', leave: 'info', away: 'warning' }[r._presence?.status] || '';
    const stText = { present: 'In', leave: 'Leave', away: 'Away', out: 'Out' }[r._presence?.status] || '';
    return (
      <Link href={href} className={`kcard emp-card ${compact ? 'compact' : ''}`}>
        <div className="emp-card-top">
          <span style={{ position: 'relative', alignSelf: 'flex-start', flex: 'none' }}>
            <Avatar name={r.name} photo={r.photo} size={compact ? 40 : 52} />
            <span className={`dot ${r._presence?.status}`} title={r._presence?.text} style={{ position: 'absolute', right: 0, top: 0 }} />
            <span className="sr">{r._presence?.text}</span>
          </span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6, justifyContent: 'space-between' }}>
              <h4 className="ellipsis">{r.name}</h4>
              {!compact && r.employee_code ? <span className="muted num" style={{ fontSize: 11, flex: 'none' }}>{r.employee_code}</span> : <span className={`ring ${r._activity}`} title={`Activities: ${r._activity}`} style={{ flex: 'none' }} />}
            </div>
            <div className="sub ellipsis" style={{ fontSize: 12.5 }}>
              {r.job_title}{!compact && r._n?.department ? ` · ${r._n.department}` : ''}
            </div>
            {!compact && r.work_email && <div className="sub ellipsis row gap4" style={{ marginTop: 6, fontSize: 12 }}><Icon name="mail" size={12} style={{ flex: 'none' }} /><span className="ellipsis">{r.work_email}</span></div>}
            {!compact && r.work_mobile && <div className="sub ellipsis row gap4" style={{ fontSize: 12 }}><Icon name="phone" size={12} style={{ flex: 'none' }} /><span className="ellipsis">{r.work_mobile}</span></div>}
            {!compact && !r.work_email && r._n?.manager && <div className="sub ellipsis row gap4" style={{ marginTop: 6, fontSize: 12 }}><Icon name="user" size={12} style={{ flex: 'none' }} /><span className="ellipsis">Reports to {r._n.manager}</span></div>}
          </div>
        </div>
        <div className="emp-card-foot">
          <div className="row wrap gap4" style={{ minWidth: 0 }}>
            {r._n?.location && <span className="emp-loc">{r._n.location}</span>}
            {tags.slice(0, compact ? 1 : 2).map(t => <Tag key={t}>{t}</Tag>)}
          </div>
          {!compact && (
            <div className="row" style={{ gap: 6, flex: 'none' }}>
              {stText && <Chip tone={stTone} style={{ padding: '2px 8px', fontSize: 11 }}>{stText}</Chip>}
              <span className={`ring ${r._activity}`} title={`Activities: ${r._activity}`} style={{ flex: 'none' }} />
            </div>
          )}
        </div>
      </Link>
    );
  }
  if (mod === 'candidate') {
    return (
      <Link href={href} className={`kcard ${r._idle ? 'idle' : ''}`} draggable onDragStart={e => e.dataTransfer.setData('text/plain', String(r.id))}>
        <h4>{r.name}</h4>
        <div className="sub">{r._n.job}</div>
        <Stars n={r.rating} onChange={onRate && (n => onRate(r, n))} />
        <div className="row">
          <Chip tone="info">{title(r.source)}</Chip>
          {r._days > 0 && <span className={`muted ${r._idle ? 'b' : ''}`} style={{ fontSize: 12.5, ...(r._idle ? { color: 'var(--warning-text)' } : {}) }}>{r._days}d in stage</span>}
          <span className="right"><Avatar name={r._n.recruiter} size={24} /></span>
        </div>
      </Link>
    );
  }
  if (mod === 'trip') {
    const w = r._wallet || {};
    return (
      <Link href={href} className="kcard" style={{ flexDirection: 'column', gap: 10 }}>
        <div className="row"><h4 className="grow">{r.name}</h4><StateChip model="trip" state={r.state} /></div>
        <div className="sub">{fdate(r.from, true)} to {fdate(r.to)}</div>
        <div className="row" style={{ gap: 18, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
          <span><small className="muted">Advance</small><br /><b className="num">{inr(w.advance)}</b></span>
          <span><small className="muted">Spent</small><br /><b className="num">{inr(w.spent)}</b></span>
          <span><small className="muted">{w.balance >= 0 ? 'Balance' : 'To reimburse'}</small><br /><b className="num" style={{ color: w.balance < 0 ? 'var(--danger-text)' : 'var(--success-text)' }}>{inr(Math.abs(w.balance))}</b></span>
        </div>
      </Link>
    );
  }
  if (mod === 'job') {
    return (
      <div className="kcard" style={{ flexDirection: 'column', gap: 10 }}>
        <div className="row">
          <Link href={href} className="grow"><h4>{r.name}</h4></Link>
          {r.recruiting ? <Chip tone="success">Open</Chip> : <Chip>Closed</Chip>}
        </div>
        <div className="sub">{r._n.department}{r._n.location ? `, ${r._n.location}` : ''}</div>
        <div className="row wrap">
          <Link className="btn sm primary" href={`/a/recruitment/applications?v=kanban&fac=${encodeURIComponent(JSON.stringify([['job', r.name]]))}`}>
            {r._new} new application{r._new === 1 ? '' : 's'}
          </Link>
          <span className="muted" style={{ fontSize: 12.5 }}>{r._applications} in pipeline · {r._filled}/{r.budgeted || 0} filled</span>
        </div>
      </div>
    );
  }
  if (mod === 'onboarding') {
    return (
      <Link href={href} className="kcard" style={{ flexDirection: 'column', gap: 8 }}>
        <h4>{r.name}</h4>
        <div className="sub">Joining {fdate(r.joining)}</div>
        <div className="meter"><i style={{ width: `${r._progress}%` }} /></div>
        <div className="row"><span className="muted" style={{ fontSize: 12.5 }}>{r._progress}% done · docs {r._docs}</span>{r._overdue > 0 && <Chip tone="danger">{r._overdue} overdue</Chip>}</div>
      </Link>
    );
  }
  if (mod === 'ticket') {
    return (
      <Link href={href} className="kcard" style={{ flexDirection: 'column', gap: 8 }}>
        <h4>{r.name}</h4>
        <div className="sub">{r._n.employee} · {title(r.category)}</div>
        <div className="row">
          <Chip tone={{ high: 'danger', normal: 'info' }[r.priority] || ''}>{title(r.priority)}</Chip>
          <Chip tone={{ overdue: 'danger', today: 'warning', ok: 'success' }[r._sla] || ''}>{r._sla === 'ok' ? 'Within SLA' : title(r._sla)}</Chip>
        </div>
      </Link>
    );
  }
  const cols = (menu.cols || []).filter(c => c !== 'name' && c !== menu.stage).slice(0, 3);
  return (
    <Link href={href} className="kcard" style={{ flexDirection: 'column', gap: 6 }}>
      <div className="row"><h4 className="grow">{r._name}</h4>{m.states && menu.stage !== 'state' && <StateChip model={mod} state={r.state} />}</div>
      {cols.map(c => <div className="sub row" key={c}><span>{COMPUTED[c] || m.fields[c]?.label}:</span><Cell {...{ m, col: c, r }} /></div>)}
      {mod === 'article' && <div className="sub">{String(r.body || '').slice(0, 140)}</div>}
    </Link>
  );
}

function Kanban({ menu, m, rows, st, open, reload }) {
  const { toast } = useApp();
  const [over, setOver] = useState(null);
  const field = menu.stage;
  if (!field) return <div className={`kgrid ${st?.ly === 'compact' ? 'compact' : ''}`}>{rows.map(r => <Card key={r.id} {...{ menu, m, r, open }} compact={st?.ly === 'compact'} />)}</div>;
  const stages = menu.stages || (field === 'state' ? m.states : m.fields[field].options);
  const drag = !menu.readonlyStage;
  const move = async (id, stage) => {
    const r = rows.find(z => z.id === id);
    if (!r || r[field] === stage) return;
    try {
      const u = await api(`r/${menu.model}/${id}`, { method: 'PATCH', body: { [field]: stage } });
      if (menu.model === 'candidate' && stage === 'offer' && u._offer) toast('Draft offer created from the approved template', { link: `/r/offer/${u._offer}`, linkLabel: 'Open offer' });
      else toast(`${r._name} moved to ${title(stage)}`);
      reload();
    } catch (e) { toast(e.message, { error: true }); }
  };
  const rate = async (r, n) => {
    try { await api(`r/candidate/${r.id}`, { method: 'PATCH', body: { rating: n } }); reload(); } catch (e) { toast(e.message, { error: true }); }
  };
  return (
    <div className="kcols">
      {stages.map(s => {
        const rs = rows.filter(r => (field === 'state' ? r.state : r[field]) === s);
        const idle = rs.filter(r => r._idle || r._sla === 'overdue' || r._overdue > 0).length;
        return (
          <section
            key={s}
            className={`kcol ${over === s ? 'over' : ''}`}
            onDragOver={drag ? e => { e.preventDefault(); setOver(s); } : undefined}
            onDragLeave={() => setOver(null)}
            onDrop={drag ? e => { e.preventDefault(); setOver(null); move(Number(e.dataTransfer.getData('text/plain')), s); } : undefined}
            aria-label={`${title(s)}, ${rs.length}`}
          >
            <header><b>{m.stateLabels?.[s] || title(s)}</b><span className="num">{rs.length}</span></header>
            <div className="kbar">
              <i style={{ width: `${rs.length ? ((rs.length - idle) / rs.length) * 100 : 0}%`, background: 'var(--success)' }} />
              <i style={{ width: `${rs.length ? (idle / rs.length) * 100 : 0}%`, background: 'var(--warning)' }} />
            </div>
            {rs.map(r => <Card key={r.id} {...{ menu, m, r, open }} onRate={menu.model === 'candidate' ? rate : null} />)}
          </section>
        );
      })}
    </div>
  );
}

// ---------- calendar ----------
export function MonthGrid({ month, setMonth, events, onDay, title: heading, range }) {
  const first = new Date(month + '-01T00:00:00');
  const start = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const t = today();
  const shift = n => { const d = new Date(first.getFullYear(), first.getMonth() + n, 1); setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  const cells = [...Array(start).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  return (
    <div className="card">
      <div className="row pad">
        <h2 style={{ fontSize: 18 }} className="grow">{heading || first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
        <button className="btn sm icon" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="left" size={16} /></button>
        <button className="btn sm" onClick={() => setMonth(t.slice(0, 7))}>Today</button>
        <button className="btn sm icon" aria-label="Next month" onClick={() => shift(1)}><Icon name="chev" size={16} /></button>
      </div>
      <div className="cal">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div className="dow" key={d}>{d}</div>)}
        {cells.map((d, i) => d ? (
          <div
            key={d}
            className={`day ${d === t ? 'today' : ''} ${range && d >= range[0] && d <= range[1] ? 'sel' : ''}`}
            onMouseDown={() => onDay?.(d, 'down')}
            onMouseEnter={() => onDay?.(d, 'enter')}
            onMouseUp={() => onDay?.(d, 'up')}
            role="button"
            tabIndex={0}
            aria-label={fdate(d)}
            onKeyDown={e => e.key === 'Enter' && onDay?.(d, 'click')}
          >
            <span className="n">{+d.slice(8)}</span>
            {(events[d] || []).map((e, j) => e.href
              ? <Link key={j} href={e.href} className={`ev ${e.cls || ''}`} style={{ background: e.color, borderColor: e.color, color: e.cls === 'pending' ? e.color : undefined }} title={e.label} onMouseDown={z => z.stopPropagation()}>{e.label}</Link>
              : <span key={j} className={`ev ${e.cls || ''}`} style={{ background: e.color }} title={e.label}>{e.label}</span>
            )}
          </div>
        ) : <div key={'x' + i} className="day off" />)}
      </div>
    </div>
  );
}

function Calendar({ menu, m, rows, open, newHref, canNew }) {
  const nav = useNav();
  const [month, setMonth] = useState(today().slice(0, 7));
  const df = menu.dateField || Object.values(m.fields).find(f => f.type === 'date')?.name;
  const events = {};
  for (const r of rows) {
    const a = String(r[df] || '').slice(0, 10);
    if (!a) continue;
    const b = String((menu.dateEnd && r[menu.dateEnd]) || a).slice(0, 10);
    for (let d = a, n = 0; d <= b && n < 62; d = addDays(d, 1), n++) {
      (events[d] ||= []).push({
        label: r._name + (r[df]?.length > 10 ? ` ${r[df].slice(11, 16)}` : ''),
        href: open(r),
        color: { success: 'var(--success)', warning: 'var(--warning)', danger: 'var(--danger)' }[r._overdue ? 'danger' : tone(r.state)] || 'var(--info)',
      });
    }
  }
  return <MonthGrid {...{ month, setMonth, events }} onDay={(d, how) => how === 'up' && canNew && nav.go(`${newHref}${newHref.includes('?') ? '&' : '?'}date=${d}&df=${df}`)} />;
}

// ---------- pivot and graph (FR-08.6) ----------
const measureOf = (menu, m) => (menu.measure ? { key: menu.measure, label: m.fields[menu.measure].label, money: m.fields[menu.measure].type === 'money' } : null);
const agg = (rs, ms) => (ms ? rs.reduce((s, r) => s + (r[ms.key] || 0), 0) : rs.length);

function Pivot({ menu, m, rows, st, setQ }) {
  const nav = useNav();
  const g = st.g || menu.groups?.[0] || (m.states ? 'state' : Object.keys(m.fields)[0]);
  const g2 = nav.q.get('g2');
  const [useSum, setUseSum] = useState(true);
  const ms = useSum ? measureOf(menu, m) : null;
  const opts = [...new Set([...(menu.groups || []), ...(m.states ? ['state'] : [])])];
  const lab = k => (k === 'state' ? 'Status' : m.fields[k]?.label);
  const rk = [...new Set(rows.map(r => groupLabel(m, g, r)))].sort();
  const ck = g2 ? [...new Set(rows.map(r => groupLabel(m, g2, r)))].sort() : [];
  const cell = (a, b) => rows.filter(r => groupLabel(m, g, r) === a && (!b || groupLabel(m, g2, r) === b));
  const f = v => (ms?.money ? inr(v) : Math.round(v * 100) / 100);
  return (
    <div>
      <div className="row pad wrap">
        <span className="row">Rows<Select style={{ width: 170 }} aria-label="Rows" value={g} onChange={e => setQ({ g: e.target.value })}>{opts.map(k => <option key={k} value={k}>{lab(k)}</option>)}</Select></span>
        <span className="row">Columns<Select style={{ width: 170 }} aria-label="Columns" value={g2 || ''} onChange={e => setQ({ g2: e.target.value || null })}><option value="">None</option>{opts.filter(k => k !== g).map(k => <option key={k} value={k}>{lab(k)}</option>)}</Select></span>
        {measureOf(menu, m) && <span className="row">Measure<Select style={{ width: 170 }} aria-label="Measure" value={useSum ? 's' : 'c'} onChange={e => setUseSum(e.target.value === 's')}><option value="s">Sum of {measureOf(menu, m).label.toLowerCase()}</option><option value="c">Count</option></Select></span>}
        <button className="btn sm right" onClick={() => downloadCsv(`${menu.model}-pivot.csv`, [lab(g), ...ck, 'Total'], rk.map(a => [a, ...ck.map(b => agg(cell(a, b), ms)), agg(cell(a), ms)]))}><Icon name="download" size={15} />Download</button>
      </div>
      <div className="table-wrap">
        <table className="list">
          <thead><tr><th>{lab(g)}</th>{ck.map(c => <th key={c} className="r">{c}</th>)}<th className="r">Total</th></tr></thead>
          <tbody>{rk.map(a => <tr key={a}><td className="b">{a}</td>{ck.map(b => <td key={b} className="r num">{f(agg(cell(a, b), ms)) || ''}</td>)}<td className="r num b">{f(agg(cell(a), ms))}</td></tr>)}</tbody>
          <tfoot><tr><td>Total</td>{ck.map(b => <td key={b} className="r num">{f(agg(rows.filter(r => groupLabel(m, g2, r) === b), ms))}</td>)}<td className="r num">{f(agg(rows, ms))}</td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}

function Graph({ menu, m, rows, st, setQ }) {
  const g = st.g || menu.groups?.[0] || (m.states ? 'state' : 'name');
  const ms = measureOf(menu, m);
  const by = new Map();
  for (const r of rows) {
    const k = groupLabel(m, g, r);
    (by.get(k) || by.set(k, []).get(k)).push(r);
  }
  const data = [...by.entries()].map(([label, rs]) => ({ label, value: agg(rs, ms) })).sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="pad24">
      <div className="row" style={{ marginBottom: 18 }}>
        <h3 className="grow">{ms ? `${ms.label} by ` : 'Count by '}{g === 'state' ? 'status' : m.fields[g]?.label.toLowerCase()}</h3>
        <Select aria-label="Group by" style={{ width: 190 }} value={g} onChange={e => setQ({ g: e.target.value })}>
          {[...new Set([...(menu.groups || []), ...(m.states ? ['state'] : [])])].map(k => <option key={k} value={k}>{k === 'state' ? 'Status' : m.fields[k]?.label}</option>)}
        </Select>
      </div>
      <div className="bars">
        {data.map(d => (
          <button
            key={d.label}
            className="b1"
            style={{ background: 'none', border: 0, padding: '4px 0', cursor: 'pointer', textAlign: 'left' }}
            title="Open the underlying list"
            onClick={() => setQ({ v: 'list', g: null, fac: JSON.stringify([...st.fac, ...(d.label === 'Not set' || g === 'state' ? [] : [[g, d.label]])]) })}
          >
            <span className="ellipsis">{d.label}</span>
            <i style={{ width: `${(d.value / max) * 100}%` }} />
            <span className="num b">{ms?.money ? inr(d.value) : d.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ActivityBoard({ model }) { // FR-25.4
  const { data, error } = useLoad(() => x('activityBoard', { model }), [model]);
  if (error) return <div className="pad"><ErrorBanner error={error} /></div>;
  if (!data) return <Skeleton />;
  if (!data.rows.length) return <Empty icon="activity" title="No planned activities">Schedule one from any record&apos;s Activities button.</Empty>;
  return (
    <div className="table-wrap">
      <table className="list">
        <thead><tr><th>Record</th>{data.types.map(t => <th key={t}>{title(t)}</th>)}</tr></thead>
        <tbody>
          {data.rows.map(r => (
            <tr key={r.id} className="rec">
              <td><Link className="b" href={`/r/${model}/${r.id}`}>{r.name}</Link></td>
              {data.types.map(t => (
                <td key={t}>
                  {r.cells[t] && <Chip tone={{ overdue: 'danger', today: 'warning', planned: 'success' }[r.cells[t].state]}>{r.cells[t].n} due {fdate(r.cells[t].due, true)}</Chip>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
