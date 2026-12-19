'use client';
// ESS and manager home (FR-07.6, FR-07.8): Donezo + Crextio fused bento cockpit driven strictly by real server data.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { x, useLoad, useApp, Icon, Avatar, Chip, Skeleton, ErrorBanner, fdate, today, pad, period, addDays } from './core';

const hm = m => `${Math.floor(m / 60)}h ${pad(Math.round(m % 60))}m`;
const localNow = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const hhmm = () => new Date().toTimeString().slice(0, 5);
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function EmployeeSpotlight({ me, day }) {
  return (
    <section className="emp-spot" aria-label="Employee card">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Chip tone={day.open ? 'success' : undefined} style={{ background: 'rgba(255,255,255,0.9)', color: 'var(--text)' }}>
          {day.open ? 'Checked in' : day.minutes ? 'Checked out' : 'Off duty'}
        </Chip>
        {me.employee && (
          <Link href={`/r/employee/${me.employee}`} className="fig-arrow" aria-label="Open my profile" style={{ background: 'rgba(255,255,255,0.9)' }}>
            <Icon name="arrowUR" size={14} />
          </Link>
        )}
      </div>

      <div className="emp-spot-body">
        <Avatar name={me.name} size={62} />
        <div className="emp-spot-name">{me.name}</div>
        <div className="emp-spot-sub">{me.location_name || 'G-TEC Education'}</div>
      </div>

      <Link href={me.employee ? `/r/employee/${me.employee}` : '/a/attendance/day'} className="emp-spot-pill">
        <Icon name="clock" size={13} />
        <span className="ellipsis">{day.open ? `In ${day.open}${day.shift ? ` · ${day.shift.replace('-', '–')}` : ''}` : day.shift ? day.shift.replace('-', '–') : 'Open profile'}</span>
      </Link>
    </section>
  );
}

function ShiftStemAnalytics({ day, clock, worked }) {
  const shift = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/.exec(day.shift || '');
  const startMin = shift ? mins(shift[1]) : 9 * 60 + 30;
  const endMin = shift ? mins(shift[2]) : 18 * 60;
  const span = Math.max(60, endMin - startMin);
  const nowMin = mins(clock);
  const progressPct = Math.min(100, Math.max(0, Math.round((worked / span) * 100)));

  const slots = Array.from({ length: 8 }, (_, idx) => {
    const slotStart = startMin + (span * idx) / 8;
    const slotEnd = startMin + (span * (idx + 1)) / 8;
    const h = Math.floor(slotStart / 60);
    const label = `${pad(h)}`;
    const activeNow = day.open && nowMin >= slotStart && nowMin < slotEnd;
    const filled = day.open ? nowMin >= slotEnd : worked >= (span * (idx + 1)) / 8;
    const heightPct = 36 + ((idx % 4) * 14) + (idx === 4 ? 14 : 0);
    return { label, activeNow, filled, heightPct };
  });

  return (
    <section className="panel" aria-labelledby="prog-h">
      <div className="panel-head" style={{ marginBottom: 4 }}>
        <h2 id="prog-h">Progress</h2>
        <Link href="/a/attendance/day" className="fig-arrow" aria-label="Open attendance day view"><Icon name="arrowUR" size={14} /></Link>
      </div>
      <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
        <b className="num" style={{ font: '700 32px/1 var(--font-head)' }}>{hm(worked)}</b>
        <span className="muted" style={{ fontSize: 12.5 }}>worked today</span>
      </div>
      <div className="stem-bars" role="img" aria-label={`Shift progress ${progressPct}%`}>
        {slots.map((s, idx) => (
          <div className="stem-col" key={idx}>
            <div className={`stem ${s.activeNow ? 'now' : s.filled ? 'done' : ''}`} style={{ height: `${s.heightPct}%` }}>
              <i className="stem-dot" />
              {s.activeNow && <span className="stem-pill num">{progressPct}%</span>}
            </div>
            <span className="stem-lbl num">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function RadialTimeTracker({ day, clock, worked, reload }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    const send = async pos => {
      try {
        const r = await x('punch', pos || {}, { queue: { at: localNow() } });
        toast(r.queued ? 'No connection. Saved on this device and will sync with the original time.' : `Checked ${r.point === 'in' ? 'in' : 'out'} at ${r.time}`);
        reload();
      } catch (e) { toast(e.message, { error: true }); }
      setBusy(false);
    };
    if (day.geofence && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => send({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => { toast('Location access is needed to check in at this site. Allow it in your browser and try again.', { error: true }); setBusy(false); },
        { timeout: 8000 }
      );
    } else send();
  };

  const shift = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/.exec(day.shift || '');
  const span = shift ? Math.max(60, mins(shift[2]) - mins(shift[1])) : 510;
  const pct = Math.min(100, Math.max(0, Math.round((worked / span) * 100)));
  const r = 49;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;

  return (
    <section className="panel" aria-labelledby="trk-h">
      <div className="panel-head" style={{ marginBottom: 4 }}>
        <h2 id="trk-h">Time tracker</h2>
        <Link href="/a/attendance/day" className="fig-arrow" aria-label="Attendance day view"><Icon name="arrowUR" size={14} /></Link>
      </div>
      <div className="radial-wrap">
        <svg width="124" height="124" viewBox="0 0 124 124" aria-label={`Clock ${clock}, ${pct}% of shift`}>
          <circle cx="62" cy="62" r={r} fill="none" stroke="#DCE4F0" strokeWidth="7" strokeDasharray="3 5" />
          <circle
            cx="62"
            cy="62"
            r={r}
            fill="none"
            stroke={day.open ? 'var(--royal)' : 'var(--navy)'}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            transform="rotate(-90 62 62)"
          />
          <text x="62" y="62" textAnchor="middle" fontFamily="var(--font-head)" fontSize="22" fontWeight="800" fill="var(--text)">{clock}</text>
          <text x="62" y="80" textAnchor="middle" fontFamily="var(--font-body)" fontSize="11" fontWeight="600" fill="var(--muted)">
            {day.open ? `In since ${day.open}` : 'Work Time'}
          </text>
        </svg>

        <div className="radial-controls">
          <div className="row gap8">
            <button
              className={`radial-btn ${!day.open ? 'dark' : 'stop'}`}
              disabled={busy}
              onClick={go}
              aria-label={day.open ? 'Check out' : 'Check in'}
              title={day.open ? 'Check out' : 'Check in'}
            >
              <Icon name={day.open ? 'stop' : 'play'} size={16} />
            </button>
            <span className="b" style={{ fontSize: 13 }}>{busy ? 'Saving…' : day.open ? 'Check out' : 'Check in'}</span>
          </div>
          <Link href="/a/attendance/corrections" className="radial-btn dark" aria-label="Attendance corrections" title="Corrections">
            <Icon name="clock" size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function StackedTasksCard({ data }) {
  const acks = data.notices.filter(n => n.ack_required);
  const ackDone = acks.filter(n => n.acked).length;
  const totalItems = acks.length + data.tasks.length + (data.approvals > 0 ? 1 : 0);
  const pct = totalItems ? Math.round((ackDone / totalItems) * 100) : 100;
  const t0 = today();

  return (
    <section className="card stack-card" aria-labelledby="stk-h">
      <div className="stack-top">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <h2 id="stk-h" style={{ fontSize: 17 }}>Action items</h2>
          <b className="num" style={{ font: '700 22px var(--font-head)' }}>{pct}%</b>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 0.6fr', gap: 6 }}>
          <div style={{ height: 28, borderRadius: 9, background: 'var(--royal)', color: '#fff', fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', padding: '0 10px' }}>
            {data.tasks.length} Tasks
          </div>
          <div style={{ height: 28, borderRadius: 9, background: 'var(--navy-800)', color: '#fff', fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', padding: '0 10px' }}>
            {data.approvals} Appr.
          </div>
          <div style={{ height: 28, borderRadius: 9, background: '#94A3B8', color: '#fff', fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {acks.length - ackDone} Ack
          </div>
        </div>
      </div>

      <div className="stack-dark">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3>My Tasks</h3>
          <span className="num" style={{ fontSize: 15, fontWeight: 700, color: '#CBD5E1' }}>{data.tasks.length}</span>
        </div>
        {data.approvals > 0 && (
          <Link href="/a/approvals/inbox" className="stack-item">
            <span className="stack-ico"><Icon name="check" size={14} /></span>
            <span className="grow">
              <b style={{ display: 'block', fontSize: 13 }}>{data.approvals} request{data.approvals > 1 ? 's' : ''} to approve</b>
              <small style={{ color: '#94A3B8', fontSize: 11.5 }}>Approvals inbox</small>
            </span>
            <span className="stack-check"><Icon name="chev" size={12} /></span>
          </Link>
        )}
        {data.tasks.slice(0, 4).map(t => (
          <Link key={t.id} href={t.link} className="stack-item">
            <span className="stack-ico"><Icon name="file" size={14} /></span>
            <span className="grow">
              <b className="ellipsis" style={{ display: 'block', fontSize: 13 }}>{t.summary}</b>
              <small style={{ color: '#94A3B8', fontSize: 11.5 }}>{t.overdue ? 'Overdue' : t.due === t0 ? 'Due today' : fdate(t.due, true)}</small>
            </span>
            <span className={`stack-check ${t.overdue ? 'late' : ''}`}><Icon name={t.overdue ? 'alert' : 'check'} size={12} /></span>
          </Link>
        ))}
        {!data.tasks.length && !data.approvals && (
          <div style={{ color: '#9FB4CE', fontSize: 13, padding: '8px 0' }}>All tasks completed.</div>
        )}
      </div>
    </section>
  );
}

function QuickLinksAccordion({ me, payslip }) {
  const links = [
    me.employee && { label: 'Employee profile & records', sub: 'Work, private, documents', href: `/r/employee/${me.employee}`, icon: 'user' },
    { label: 'Payslips & salary history', sub: payslip ? `${period(payslip.period)} ready` : 'View payslips', href: payslip ? `/payslip/${payslip.id}` : '/a/payroll/payslips', icon: 'rupee' },
    { label: 'Tax & declarations', sub: 'TDS certificate & regime', href: '/a/payroll/tax', icon: 'file' },
    { label: 'Assigned assets & privacy', sub: 'Devices, consents, requests', href: '/a/assets/mine', icon: 'box' },
  ].filter(Boolean);

  return (
    <section className="card" style={{ padding: '6px 4px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }} aria-label="Quick employee sections">
      {links.map(l => (
        <Link key={l.label} href={l.href} className="acc-item">
          <span className="row" style={{ gap: 11, minWidth: 0, flex: 1 }}>
            <span className="app-ico" style={{ '--c': 'var(--navy)', width: 32, height: 32, borderRadius: 9 }}><Icon name={l.icon} size={15} /></span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <div className="b ellipsis">{l.label}</div>
              <div className="muted ellipsis" style={{ fontSize: 12, fontWeight: 500 }}>{l.sub}</div>
            </span>
          </span>
          <Icon name="chev" size={16} style={{ color: 'var(--muted)', flex: 'none' }} />
        </Link>
      ))}
    </section>
  );
}

function WeekScheduleCard({ data }) {
  const base = data.day.date;
  const d0 = new Date(base + 'T00:00:00');
  const monOffset = -((d0.getDay() + 6) % 7);
  const week = Array.from({ length: 6 }, (_, i) => {
    const dt = addDays(base, monOffset + i);
    const dd = new Date(dt + 'T00:00:00');
    return { dt, dow: DAY_SHORT[dd.getDay()], day: +dt.slice(8), isToday: dt === base };
  });

  return (
    <section className="panel" aria-labelledby="sched-h">
      <div className="panel-head">
        <h2 id="sched-h">This week</h2>
        <Link href="/a/timeoff/mine" className="btn sm">Open calendar</Link>
      </div>
      <div className="week-days">
        {week.map(w => (
          <div key={w.dt} className={`week-day ${w.isToday ? 'on' : ''}`}>
            <span>{w.dow}</span>
            <b className="num">{w.day}</b>
          </div>
        ))}
      </div>
      <div className="stack gap8" style={{ marginTop: 12 }}>
        <div className="row" style={{ padding: '10px 12px', borderRadius: 14, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
          <div className="grow" style={{ minWidth: 0 }}>
            <b style={{ fontSize: 13.5 }}>Today&apos;s shift</b>
            <div className="muted ellipsis" style={{ fontSize: 12 }}>{data.day.shift ? data.day.shift.replace('-', '–') : 'Standard schedule'} · {data.day.location || 'Any location'}</div>
          </div>
          <Chip tone={data.day.open ? 'success' : 'info'}>{data.day.open ? `In ${data.day.open}` : 'Scheduled'}</Chip>
        </div>
        {data.tasks.slice(0, 1).map(t => (
          <Link key={t.id} href={t.link} className="row" style={{ padding: '10px 12px', borderRadius: 14, background: 'linear-gradient(90deg, var(--navy) 0%, var(--royal) 100%)', color: '#fff', textDecoration: 'none' }}>
            <div className="grow" style={{ minWidth: 0 }}>
              <b className="ellipsis" style={{ display: 'block', fontSize: 13, color: '#fff' }}>{t.summary}</b>
              <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.82)' }}>Due {fdate(t.due, true)}</div>
            </div>
            <Icon name="chev" size={16} style={{ flex: 'none' }} />
          </Link>
        ))}
      </div>
    </section>
  );
}

function TeamOrNoticesCard({ data, reload }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(null);
  const ack = n => {
    setBusy(n.model + n.id);
    x('acknowledge', { model: n.model, id: n.id })
      .then(() => { toast(`Acknowledged ${n.title}`); reload(); })
      .catch(e => toast(e.message, { error: true }))
      .finally(() => setBusy(null));
  };

  if (data.team) {
    const people = [
      ...data.team.in.map(p => ({ ...p, status: 'Inside', tone: 'success' })),
      ...data.team.leave.map(p => ({ ...p, status: 'On leave', tone: 'info' })),
      ...data.team.out.map(p => ({ ...p, status: 'Not in', tone: 'warning' })),
    ];
    return (
      <section className="panel" aria-labelledby="team-h">
        <div className="panel-head">
          <h2 id="team-h">Team today</h2>
          <Link href="/a/dashboards/team" className="btn sm">Dashboard</Link>
        </div>
        <ul className="rows">
          {people.slice(0, 3).map(p => (
            <li key={p.id} className="row-item">
              <Avatar name={p.name} size={32} />
              <span className="grow" style={{ minWidth: 0 }}>
                <Link href={`/r/employee/${p.id}`} style={{ color: 'var(--text)' }}><b className="ellipsis">{p.name}</b></Link>
                <small className="ellipsis">{p.job_title || 'Team member'}</small>
              </span>
              <Chip tone={p.tone}>{p.status}</Chip>
            </li>
          ))}
          {!people.length && <li className="empty-row">No direct reports assigned yet.</li>}
        </ul>
      </section>
    );
  }

  return (
    <section className="panel" aria-labelledby="notices-h">
      <div className="panel-head">
        <h2 id="notices-h">Policies &amp; notices</h2>
        <Link href="/a/compliance/policies" className="btn sm">All policies</Link>
      </div>
      <ul className="rows">
        {data.notices.slice(0, 3).map(n => {
          const todo = n.ack_required && !n.acked;
          return (
            <li key={n.model + n.id} className={`row-item ${todo ? 'todo' : n.acked ? 'done' : ''}`}>
              <span className="ico"><Icon name={n.acked ? 'check' : n.model === 'policy' ? 'file' : 'megaphone'} size={15} /></span>
              <span className="grow" style={{ minWidth: 0 }}>
                <b className="ellipsis">{n.title}</b>
                {n.body && <small className="ellipsis">{n.body}</small>}
              </span>
              {todo ? (
                <button className="btn sm" disabled={busy === n.model + n.id} onClick={() => ack(n)}>
                  {busy === n.model + n.id ? 'Saving…' : 'Acknowledge'}
                </button>
              ) : (
                <Chip tone={n.acked ? 'success' : undefined}>{n.acked ? 'Done' : 'Info'}</Chip>
              )}
            </li>
          );
        })}
        {!data.notices.length && <li className="empty-row">No active announcements or policies.</li>}
      </ul>
    </section>
  );
}

export function EssHome() {
  const { me } = useApp();
  const { data, reload, error } = useLoad(() => x('ess'), []);
  const [clock, setClock] = useState(hhmm());
  useEffect(() => { if (data?.day?.time) setClock(data.day.time); }, [data?.day?.time]);
  useEffect(() => { const t = setInterval(() => setClock(hhmm()), 20000); return () => clearInterval(t); }, []);

  if (error) return <ErrorBanner error={error} retry={reload} />;
  if (!data) return <div className="home-skel"><Skeleton rows={5} h={28} /></div>;
  if (data.none) return null;

  const d = new Date(data.day.date + 'T00:00:00');
  const worked = (data.day.minutes || 0) + (data.day.open ? Math.max(0, mins(clock) - mins(data.day.open)) : 0);
  const shift = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/.exec(data.day.shift || '');
  const span = shift ? Math.max(60, mins(shift[2]) - mins(shift[1])) : 510;
  const shiftPct = Math.min(100, Math.max(0, Math.round((worked / span) * 100)));
  const totalLeaveLeft = data.balances.filter(b => !b.unlimited).reduce((s, b) => s + b.remaining, 0);

  return (
    <div className="home">
      <section className="crex-top" aria-label="My day">
        <div className="crex-left">
          <div className="hello">
            <h1>Welcome in, {data.name}</h1>
            <p>
              {WEEKDAY[d.getDay()]} {fdate(data.day.date)}
              {data.day.shift ? ` · ${data.day.shift.replace('-', '–')}` : ''}
              {me.location_name ? ` · ${me.location_name}` : ''}
            </p>
          </div>
          <div className="crex-ribbon">
            {data.balances.slice(0, 3).map((b, i) => {
              const pct = b.unlimited || !b.entitlement ? 100 : Math.min(100, Math.max(0, Math.round((b.remaining / b.entitlement) * 100)));
              return (
                <div key={b.type} className="crex-seg-wrap">
                  <span className="crex-seg-lbl">{b.name}</span>
                  <div className={`crex-seg ${i === 2 ? 'royal' : ''}`}>{b.unlimited ? `${b.taken} used` : `${pct}% left`}</div>
                </div>
              );
            })}
            <div className="crex-seg-wrap">
              <span className="crex-seg-lbl">Today&apos;s shift</span>
              <div className="crex-seg hatch">{shiftPct}% done</div>
            </div>
          </div>
        </div>

        <div className="crex-right">
          <div className="quick">
            <Link className="btn primary" href="/a/timeoff/mine?new=1"><Icon name="plus" size={16} />Apply for leave</Link>
            <Link className="btn" href="/r/ticket/new">Raise a ticket</Link>
            {data.approvals > 0 && <Link className="btn" href="/a/approvals/inbox">{data.approvals} to approve</Link>}
          </div>
          <div className="crex-counters">
            <Link href="/a/timeoff/mine" className="crex-stat">
              <span className="crex-stat-val num"><Icon name="plane" size={18} style={{ color: 'var(--navy)' }} />{totalLeaveLeft}</span>
              <small>Leave days left</small>
            </Link>
            <Link href="/a/approvals/inbox" className="crex-stat">
              <span className="crex-stat-val num"><Icon name="check" size={18} style={{ color: 'var(--royal)' }} />{data.approvals}</span>
              <small>Approvals</small>
            </Link>
            <Link href="/a/approvals/mine" className="crex-stat">
              <span className="crex-stat-val num"><Icon name="clock" size={18} style={{ color: 'var(--navy)' }} />{data.tasks.length}</span>
              <small>Open tasks</small>
            </Link>
          </div>
        </div>
      </section>

      <div className="figures">
        {data.balances.slice(0, 3).map((b, idx) => {
          const n = b.unlimited ? b.taken : b.remaining;
          return (
            <Link key={b.type} href="/a/timeoff/mine" className={`fig ${idx === 0 ? 'hero' : ''}`} aria-label={`${b.name}: ${n} days ${b.unlimited ? 'taken' : 'left'}`}>
              <div className="fig-top">
                <small>{b.name}</small>
                <span className="fig-arrow"><Icon name="arrowUR" size={14} /></span>
              </div>
              <b className="num">{n}</b>
              <div className="fig-sub">
                <span className="fig-pill">{b.unlimited ? 'Taken' : `of ${b.entitlement}`}</span>
                <span>{b.unlimited ? 'days taken' : `days left${b.pending > 0 ? ` · ${b.pending} pending` : ''}`}</span>
              </div>
            </Link>
          );
        })}
        <Link href={data.payslip ? `/payslip/${data.payslip.id}` : '/a/payroll/payslips'} className="fig slip">
          <div className="fig-top">
            <small>{data.payslip ? `${period(data.payslip.period)} payslip` : 'Payslip'}</small>
            <span className="fig-arrow"><Icon name="arrowUR" size={14} /></span>
          </div>
          <b>{data.payslip ? 'Ready' : 'None yet'}</b>
          <div className="fig-sub">
            <span>{data.payslip ? 'Open payslip' : 'See all payslips'}</span>
          </div>
        </Link>
      </div>

      <div className="fusion-grid">
        <EmployeeSpotlight me={me} day={data.day} />
        <ShiftStemAnalytics day={data.day} clock={clock} worked={worked} />
        <RadialTimeTracker day={data.day} clock={clock} worked={worked} reload={reload} />
        <StackedTasksCard data={data} />
        <QuickLinksAccordion me={me} payslip={data.payslip} />
        <WeekScheduleCard data={data} />
        <TeamOrNoticesCard data={data} reload={reload} />
      </div>
    </div>
  );
}
