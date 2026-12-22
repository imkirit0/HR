// Payroll and compensation (FR-04, FR-27). Every rate, ceiling, slab and form name comes from
// effective-dated settings (PRD 3.4): nothing statutory is hardcoded. The seeded values are
// "proposed" starting points and must be validated by the payroll and legal advisers (PRD 15).
import * as db from './db.js';
import { now, today, addDays, diffDays } from './db.js';
import { hooks, fail, SYSTEM, display, post, notify, setState, canRead, create } from './engine.js';
import { need, S, inr, dmy, isWorking, pairDay, periodLocked, balance, activeEmps, launchPlan, issueLetter } from './hr.js';

export const rpc = {};
const r0 = n => Math.round(n);
const dim = period => new Date(+period.slice(0, 4), +period.slice(5), 0).getDate();
const prev = period => { const d = new Date(+period.slice(0, 4), +period.slice(5) - 2, 1); return `${d.getFullYear()}-${db.pad(d.getMonth() + 1)}`; };

/** Monthly amounts for a structure at a given annual CTC. */
export function breakup(structure, ctc) {
  const monthly = (ctc || 0) / 12; const out = []; let basic = 0, used = 0;
  for (const c of structure?.components || []) {
    if (c.kind === 'deduction') continue;
    let amt = c.calc === 'pct_ctc' ? (monthly * c.value) / 100 : c.calc === 'pct_basic' ? (basic * c.value) / 100 : c.calc === 'fixed' ? c.value : 0;
    if (c.calc === 'balance') amt = Math.max(0, monthly - used);
    if (c.code === 'BASIC') basic = amt;
    used += amt; out.push({ code: c.code, name: c.name, amount: amt, wage: !!c.wage });
  }
  return out;
}
/** FR-04.6 / BR-13: wages (basic + DA + retaining allowance) as a share of total remuneration. */
export function wageShare(structure, ctc = 600000) {
  const b = breakup(structure, ctc); const total = b.reduce((s, c) => s + c.amount, 0);
  return total ? Math.round((b.filter(c => c.wage).reduce((s, c) => s + c.amount, 0) / total) * 1e4) / 1e4 : 0;
}
hooks.structure = { compute: s => { const share = wageShare(s); return { _wage_share: Math.round(share * 100), _wage_ok: share >= S('wage.min_share', 0.5) }; } };

function slabTax(taxable, slabs) { let tax = 0, lower = 0; for (const s of slabs) { const upto = s.upto ?? Infinity; if (taxable > lower) tax += (Math.min(taxable, upto) - lower) * s.rate; lower = upto; } return tax; }
function annualTax(e, annualGross) {
  const regime = e.tax_regime || 'new'; const cfg = S(`tds.${regime}`, null); if (!cfg) return 0;
  const dec = db.find('declaration', d => d.employee === e.id && d.state === 'verified').at(-1);
  const extra = regime === 'old' && dec ? Math.min(dec.section_80c || 0, cfg.cap_80c || 150000) + (dec.other || 0) : 0;
  const taxable = Math.max(0, annualGross - (cfg.standard_deduction || 0) - extra);
  if (taxable <= (cfg.rebate_upto || 0)) return 0;
  return slabTax(taxable, cfg.slabs) * (1 + (cfg.cess || 0));
}
const taxableOf = lines => lines.filter(l => l.kind === 'earning' && !l.nontax).reduce((s, l) => s + l.amount, 0);
/** Tax on the projected year (paid so far + this month + months still to come), less TDS already deducted, spread over the months left. */
function monthlyTds(e, period, run, taxableNow) {
  const y = +period.slice(0, 4) - (+period.slice(5) < 4 ? 1 : 0); const months = Array.from({ length: 12 }, (_, i) => `${y + (i > 8 ? 1 : 0)}-${db.pad(((i + 3) % 12) + 1)}`); // April to March
  const worked = m => { const from = e.joining > m + '-01' ? e.joining : m + '-01', to = e.lwd && e.lwd < `${m}-${dim(m)}` ? e.lwd : `${m}-${dim(m)}`; return Math.max(0, diffDays(from, to) + 1) / dim(m); };
  const income = ms => ms.reduce((s, m) => s + worked(m), 0) * ((e.ctc || 0) / 12);
  const slips = db.find('payslip', p => p.employee === e.id && p.published && p.run !== run?.id && p.period >= months[0] && p.period <= period);
  const ahead = months.filter(m => m > period && worked(m) > 0);
  // shortcut: months worked but not paid in this app (go-live during a tax year) count at the current CTC with their share of the tax already deducted; import real year-to-date figures if they differ
  const elsewhere = income(months.filter(m => m < period && !slips.some(p => p.period === m)));
  const total = slips.reduce((s, p) => s + taxableOf(p.lines), 0) + taxableNow + elsewhere + income(ahead);
  const tax = total ? annualTax(e, total) * (1 - elsewhere / total) : 0;
  const deducted = slips.reduce((s, p) => s + p.lines.filter(l => l.code === 'TDS').reduce((a, l) => a + l.amount, 0), 0);
  return Math.max(0, tax - deducted) / (ahead.length + 1);
}
function lwpDays(e, period) {
  let n = 0; const from = period + '-01', to = `${period}-${dim(period)}`;
  for (const l of db.find('leave', l => l.employee === e.id && l.state === 'approved' && l.from <= to && l.to >= from && db.get('leave_type', l.type)?.paid === false)) {
    if (l.unit !== 'full') { n += l.days; continue; }
    for (let d = l.from < from ? from : l.from; d <= (l.to > to ? to : l.to); d = addDays(d, 1)) if (isWorking(e, d)) n++;
  }
  return n;
}
export function computePayslip(e, period, run) {
  const st = db.get('structure', e.structure); const D = dim(period); const first = period + '-01', last = `${period}-${D}`;
  const start = e.joining && e.joining > first ? e.joining : first; const end = e.lwd && e.lwd < last ? e.lwd : last;
  const span = Math.max(0, diffDays(start, end) + 1); const lwp = lwpDays(e, period); const paid = Math.max(0, span - lwp); const f = paid / D;
  const lines = breakup(st, e.ctc).map(c => ({ code: c.code, name: c.name, kind: 'earning', amount: r0(c.amount * f), wage: c.wage }));
  const wageFull = breakup(st, e.ctc).filter(c => c.wage).reduce((s, c) => s + c.amount, 0);
  const ot = db.find('overtime', o => o.employee === e.id && o.state === 'approved' && o.date.slice(0, 7) === period && isWorking(e, o.date)).reduce((s, o) => s + o.hours, 0);
  if (ot) lines.push({ code: 'OT', name: `Overtime (${ot} h)`, kind: 'earning', amount: r0((wageFull / (26 * 8)) * ot * S('overtime.multiplier', 2)) });
  for (const a of db.find('adjustment', a => a.employee === e.id && a.period <= period && a.active !== false && (!a.run || a.run === run?.id)))
    lines.push({ code: a.kind.toUpperCase(), name: a.note || a.kind, kind: a.kind === 'recovery' ? 'deduction' : 'earning', amount: r0(a.amount), adjustment: a.id, nontax: a.kind === 'reimbursement' });
  const gross = lines.filter(l => l.kind === 'earning').reduce((s, l) => s + l.amount, 0);
  const wage = lines.filter(l => l.wage).reduce((s, l) => s + l.amount, 0);
  const ded = (code, name, amount) => amount > 0 && lines.push({ code, name, kind: 'deduction', amount: r0(amount) });
  const pfBase = Math.min(wage, S('pf.wage_ceiling', 15000));
  if (e.pf_applicable) ded('PF', 'Provident Fund (employee)', pfBase * S('pf.rate', 0.12));
  const esi = e.esi_applicable && gross <= S('esi.gross_limit', 21000);
  if (esi) ded('ESI', 'ESI (employee)', gross * S('esi.rate_employee', 0.0075));
  const pt = (S('pt.slabs', []).find(s => gross <= (s.upto ?? Infinity)) || {}).amount || 0; ded('PT', 'Professional Tax', pt);
  ded('TDS', 'Income tax (TDS)', monthlyTds(e, period, run, taxableOf(lines)));
  for (const l of db.find('loan', l => l.employee === e.id && l.state === 'active' && l.balance > 0)) lines.push({ code: 'LOAN', name: `${l.kind === 'loan' ? 'Loan' : 'Advance'} recovery`, kind: 'deduction', amount: Math.min(l.emi, l.balance), loan: l.id });
  const deductions = lines.filter(l => l.kind === 'deduction').reduce((s, l) => s + l.amount, 0);
  const employer = r0((e.pf_applicable ? pfBase * S('pf.rate_employer', 0.12) : 0) + (esi ? gross * S('esi.rate_employer', 0.0325) : 0));
  return { employee: e.id, period, days_paid: paid, lwp, gross, deductions, net: gross - deductions, employer, lines, prorated: span < D, wage_share: gross ? wage / gross : 0 };
}
function exceptionsFor(run, slips) {
  const out = []; let n = 0; const add = (severity, check, who, detail, employee) => out.push({ id: ++n, severity, check, who, detail, employee, resolved: false });
  const minShare = S('wage.min_share', 0.5); const seen = new Set(); const pp = prev(run.period); const idx = monthPunches(run.period);
  for (const p of slips) {
    const e = db.get('employee', p.employee);
    if (p.net < 0) add('high', 'Negative net pay', e.name, `Deductions exceed gross by ${inr(-p.net)}`, e.id);
    const st = db.get('structure', e.structure);
    if (!st) add('high', 'No salary structure', e.name, 'Assign a structure and CTC before computing', e.id);
    else if (wageShare(st, e.ctc) < minShare && !seen.has(st.id)) { seen.add(st.id); add('high', 'Wage rule check', `${st.name} template`, `Basic + DA is ${Math.round(wageShare(st, e.ctc) * 100)}% of total remuneration, below ${Math.round(minShare * 100)}% rule`); }
    const last = db.one('payslip', x => x.employee === e.id && x.period === pp && x.published);
    if (last?.net > 0 && Math.abs(p.net - last.net) / last.net > S('payroll.variance', 0.2)) add('medium', `Variance > ${Math.round(S('payroll.variance', 0.2) * 100)}%`, e.name, `Net pay ${p.net > last.net ? '+' : ''}${Math.round(((p.net - last.net) / last.net) * 100)}% vs previous month`, e.id);
    if (!e.bank_account) add('medium', 'Missing bank account', e.name, 'Payment cannot be included in the bank file', e.id);
    if (!['field', 'remote'].includes(e.work_arrangement)) {
      let miss = 0; const lv = db.find('leave', l => l.employee === e.id && l.state === 'approved');
      for (let d = run.period + '-01'; d <= `${run.period}-${dim(run.period)}` && d <= today(); d = addDays(d, 1)) {
        if ((e.joining && d < e.joining) || !isWorking(e, d) || lv.some(l => l.from <= d && l.to >= d)) continue;
        const day = pairDay(idx.get(e.id + d) || [], d); if ((!day.intervals.length && !day.open) || day.exceptions.length) miss++;
      }
      if (miss >= S('payroll.missing_days_flag', 3)) add('medium', 'Missing attendance', e.name, `${miss} days with unresolved exceptions, LWP not confirmed`, e.id);
    }
  }
  const pro = slips.filter(p => p.prorated); if (pro.length) add('low', 'Proration', `${pro.length} employee${pro.length > 1 ? 's' : ''}`, 'Joined or left during the month, prorated by calendar days');
  return out;
}
function monthPunches(period) { const m = new Map(); for (const p of db.all('punch')) if (p.employee && p.at.slice(0, 7) === period) { const k = p.employee + p.at.slice(0, 10); (m.get(k) || m.set(k, []).get(k)).push(p); } for (const a of m.values()) a.sort((x, y) => (x.at < y.at ? -1 : 1)); return m; }
const totalsOf = slips => ({ employees: slips.length, gross: slips.reduce((s, p) => s + p.gross, 0), deductions: slips.reduce((s, p) => s + p.deductions, 0), net: slips.reduce((s, p) => s + p.net, 0), employer: slips.reduce((s, p) => s + p.employer, 0) });

hooks.payroll_run = {
  beforeSave(rec, old, ctx) {
    if (old) return;
    if (!/^\d{4}-\d{2}$/.test(rec.period || '')) fail('Period must look like 2026-11');
    if (db.one('payroll_run', r => r.period === rec.period && (r.pay_group || '') === (rec.pay_group || '') && (r.kind || 'regular') === (rec.kind || 'regular') && r.active !== false && r.kind !== 'off_cycle')) fail('A run already exists for this period and pay group');
    return { kind: rec.kind || 'regular', maker: ctx.user.id, exceptions: [], totals: {}, bank_format: rec.bank_format || S('payroll.bank_format', 'Generic bulk CSV') };
  },
};
const STEPS = ['locked', 'computed', 'review', 'checker', 'approved', 'paid'];
const openHigh = run => (run.exceptions || []).filter(x => x.severity === 'high' && !x.resolved);
// leavers are paid up to their last working day, also when an earlier month is run or reopened after they left
const population = run => activeEmps().concat(db.find('employee', e => e.state === 'separated' && e.lwd?.slice(0, 7) >= run.period)).filter(e => e.ctc && (!run.pay_group || e.pay_group === run.pay_group) && (!run.entity || e.entity === run.entity) && (!e.joining || e.joining <= `${run.period}-${dim(run.period)}`));
rpc.payrollRun = (ctx, { id }) => {
  const run = db.get('payroll_run', id); if (!run || !canRead(ctx, 'payroll_run', run)) fail('Not found', 404);
  const slips = db.find('payslip', p => p.run === run.id); const last = db.one('payroll_run', r => r.period === prev(run.period) && r.state === 'paid' && (r.pay_group || '') === (run.pay_group || ''));
  const high = openHigh(run).length; const att = db.one('period_lock', l => l.kind === 'attendance' && l.period === run.period);
  return { ...run, state_label: run.state, step: Math.max(0, STEPS.indexOf(run.state)), slips: slips.map(p => ({ id: p.id, employee: p.employee, name: display('employee', p.employee), gross: p.gross, deductions: p.deductions, net: p.net, days_paid: p.days_paid, lwp: p.lwp })).sort((a, b) => a.name.localeCompare(b.name)),
    vs: last?.totals?.net && run.totals?.net ? ((run.totals.net - last.totals.net) / last.totals.net) * 100 : null, vs_label: last ? new Date(prev(run.period) + '-01').toLocaleDateString('en-GB', { month: 'short' }) : null,
    high, block: run.state === 'review' && high ? `${high} high-severity exception${high > 1 ? 's' : ''}` : null,
    controls: { attendance: att ? `Attendance locked on ${dmy(att.at)} by ${display('user', att.by)}` : null, maker: display('user', run.maker), checker: run.checker ? display('user', run.checker) : null, bank: run.bank_format },
    can: { maker: ctx.su || ctx.roles.has('pf'), checker: (ctx.su || ctx.roles.has('mg')) && ctx.user.id !== run.maker, isMaker: ctx.user.id === run.maker, override: ctx.su || ctx.roles.has('hh') } };
};
/** FR-04.10 stepped run. Only the transitions in PRD 8.2 are possible. */
rpc.payrollStep = (ctx, { id, action, reason, exception, note }) => {
  const run = db.get('payroll_run', id) || fail('Run not found', 404); need(ctx, 'pf', 'mg', 'hh');
  const at = (...s) => { if (!s.includes(run.state)) fail(`Not possible while the run is ${run.state}`); };
  const why = () => { if (!String(reason || '').trim()) fail('A reason is required'); return reason; };
  const go = (state, n, patch) => setState(ctx, 'payroll_run', id, state, n, patch);
  switch (action) {
    case 'lock': at('draft'); need(ctx, 'pf');
      for (const kind of ['attendance', 'payroll']) if (!periodLocked(kind, run.period)) db.insert('period_lock', { period: run.period, kind, by: ctx.user.id, at: now(), active: true });
      return go('locked', null, { locked_by: ctx.user.id, locked_at: now() });
    case 'unlock': at('locked'); need(ctx, 'pf', 'hh'); return go('draft', why());
    case 'compute': { at('locked', 'computed', 'review'); need(ctx, 'pf');
      for (const p of db.find('payslip', p => p.run === id)) db.remove('payslip', p.id);
      const slips = population(run).map(e => db.insert('payslip', { ...computePayslip(e, run.period, run), run: id, published: false, active: true, created_at: now() }));
      db.update('payroll_run', id, { exceptions: exceptionsFor(run, slips), totals: totalsOf(slips), maker: ctx.user.id });
      if (run.state !== 'computed') setState(ctx, 'payroll_run', id, 'computed');
      return go('review'); }
    case 'resolve': { at('review'); need(ctx, 'pf');
      if (!String(note || '').trim()) fail('Resolving an exception requires a note');
      const ex = run.exceptions.map(x => (x.id === exception ? { ...x, resolved: true, note, by: ctx.user.name } : x));
      db.audit(ctx.user, 'resolve_exception', 'payroll_run', id, note); post(ctx, 'payroll_run', id, 'note', `Exception resolved: ${run.exceptions.find(x => x.id === exception)?.check}\n${note}`);
      return db.update('payroll_run', id, { exceptions: ex }); }
    case 'send': { at('review'); if (ctx.user.id !== run.maker && !ctx.su) need(ctx, 'pf');
      const high = openHigh(run);
      if (high.length) { // acceptance 16.1: blocked unless overridden with a reason by an authorised role
        if (!(ctx.su || ctx.roles.has('hh')) || !String(reason || '').trim()) fail(`${high.length} high-severity exception${high.length > 1 ? 's are' : ' is'} open. Resolve them, or ask HR or the Super Admin to override with a reason.`);
        db.audit(ctx.user, 'override', 'payroll_run', id, reason); post(ctx, 'payroll_run', id, 'note', `High-severity exceptions overridden by ${ctx.user.name}. Reason: ${reason}`);
        db.update('payroll_run', id, { override: reason });
      }
      notify({ role: 'mg' }, { title: 'Payroll run waiting for checker approval', body: run.name, link: `/r/payroll_run/${id}`, event: 'payroll_checker', channels: 'AE' });
      return go('checker', reason); }
    case 'approve': at('checker');
      if (ctx.user.id === run.maker) fail('Checker must be a different user'); // BR-15
      need(ctx, 'mg'); return go('approved', null, { checker: ctx.user.id });
    case 'return': at('checker'); if (ctx.user.id === run.maker) fail('Checker must be a different user'); return go('review', why());
    case 'pay': { at('approved'); need(ctx, 'pf');
      for (const p of db.find('payslip', p => p.run === id)) {
        db.update('payslip', p.id, { published: true });
        for (const l of p.lines) { if (l.adjustment) db.update('adjustment', l.adjustment, { run: id }); if (l.loan) { const ln = db.get('loan', l.loan); const bal = Math.max(0, ln.balance - l.amount); db.update('loan', ln.id, { balance: bal, state: bal ? 'active' : 'closed' }); } }
        notify({ employee: p.employee }, { title: 'Your payslip is ready', body: new Date(run.period + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), link: `/payslip/${p.id}`, event: 'payslip', key: `payslip:${p.id}`, channels: 'AME' }); // BR-21: no amounts
      }
      return go('paid'); }
    case 'reopen': at('paid'); if (!ctx.su) fail('Only a Super Admin can reopen a paid run', 403); // BR-14
      db.audit(ctx.user, 'override', 'payroll_run', id, why());
      for (const p of db.find('payslip', p => p.run === id)) for (const l of p.lines) if (l.loan) { const ln = db.get('loan', l.loan); db.update('loan', ln.id, { balance: ln.balance + l.amount, state: 'active' }); } // paying again deducts it again
      return go('review', reason);
    default: fail('Unknown step');
  }
};
rpc.bankFile = (ctx, { id }) => { // BR-17: full account numbers only where processing needs them; the export is logged
  need(ctx, 'pf'); const run = db.get('payroll_run', id) || fail('Not found', 404);
  if (!['approved', 'paid'].includes(run.state)) fail('The bank file is available after checker approval');
  db.audit(ctx.user, 'export_bank_file', 'payroll_run', id, run.name);
  const rows = db.find('payslip', p => p.run === id && p.net > 0).map(p => { const e = db.get('employee', p.employee); return [e.employee_code, e.name, e.bank_name || '', e.bank_account || '', e.ifsc || '', p.net]; });
  return { name: `bank-${run.period}.csv`, csv: [['Employee ID', 'Name', 'Bank', 'Account', 'IFSC', 'Amount'], ...rows].map(r => r.map(c => `"${String(c).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\n') };
};
hooks.payslip = { readRule: (p, ctx, s) => (s.all ? true : p.employee === ctx.emp && !!p.published) };
rpc.payslip = (ctx, { id }) => {
  const p = db.get('payslip', id); if (!p || !canRead(ctx, 'payslip', p)) fail('Payslip not found', 404);
  const e = db.get('employee', p.employee); const ent = db.get('entity', e.entity) || {};
  return { ...p, employee_name: e.name, employee_code: e.employee_code, job_title: e.job_title, department: display('department', e.department), location: display('location', e.location), pan: e.pan ? '•••• ' + e.pan.slice(-4) : '', uan: e.uan, bank: e.bank_account ? '•••• ' + e.bank_account.slice(-4) : '', entity: ent.name, entity_address: ent.address, regime: e.tax_regime };
};
/** FR-04.7: the annual TDS certificate is Form 130 from tax year 2026-27, Form 16 before (mapping is configuration). */
export const taxForms = taxYear => { const start = `${taxYear.slice(0, 4)}-04`; return (S('tax.forms', [{ from: '2026-04', certificate: 'Form 130', statement: 'Form 138', term: 'Tax year' }, { from: '0000-00', certificate: 'Form 16', statement: 'Form 24Q', term: 'Financial year' }]).slice().sort((a, b) => (a.from < b.from ? 1 : -1)).find(f => f.from <= start)); };
rpc.taxCertificate = (ctx, { employee, tax_year }) => {
  const id = Number(employee) || ctx.emp; if (id !== ctx.emp) need(ctx, 'pf', 'hh');
  const e = db.get('employee', id) || fail('Not found', 404); const y = +tax_year.slice(0, 4); const form = taxForms(tax_year);
  const slips = db.find('payslip', p => p.employee === id && p.published && p.period >= `${y}-04` && p.period <= `${y + 1}-03`);
  const sum = code => slips.reduce((s, p) => s + p.lines.filter(l => l.code === code).reduce((a, l) => a + l.amount, 0), 0);
  return { form: form.certificate, statement: form.statement, term: form.term, tax_year, employee: e.name, employee_code: e.employee_code, pan: e.pan ? '•••• ' + e.pan.slice(-4) : '', months: slips.length, gross: slips.reduce((s, p) => s + p.gross, 0), tds: sum('TDS'), pf: sum('PF'), pt: sum('PT'), regime: e.tax_regime, entity: display('entity', e.entity) };
};
rpc.wageCompliance = ctx => { need(ctx, 'pf', 'hh'); return db.find('structure', s => s.active !== false).map(s => ({ id: s.id, name: s.name, share: Math.round(wageShare(s) * 100), ok: wageShare(s) >= S('wage.min_share', 0.5), employees: activeEmps().filter(e => e.structure === s.id).length })); };

// ---------- loans and advances (FR-27) ----------
hooks.loan = {
  beforeSave(rec, old) {
    if (old) return; const e = db.get('employee', rec.employee);
    if (diffDays(e.joining || today(), today()) < S('loan.min_service_days', 180)) fail(`Loans need ${S('loan.min_service_days', 180)} days of service`);
    if (e.state === 'notice') fail('Loans are not available during the notice period');
    if (db.one('loan', l => l.employee === e.id && ['to_approve', 'approved', 'active'].includes(l.state))) fail('You already have an active loan or request');
    const max = ((e.ctc || 0) / 12) * S('loan.max_multiple', 2);
    if (rec.amount > max) fail(`The maximum is ${S('loan.max_multiple', 2)} times monthly pay (${inr(max)})`);
    if (!(rec.emi > 0) || rec.emi > rec.amount) fail('Monthly recovery must be between 1 and the amount');
    return { kind: rec.kind || 'advance', balance: 0 };
  },
  guard: { disburse: rec => ({ balance: rec.amount, disbursed: today() }), close: () => ({ balance: 0 }) },
  approvalInfo: rec => ({ summary: `${rec.kind === 'loan' ? 'Loan' : 'Salary advance'} ${inr(rec.amount)}, recovery ${inr(rec.emi)}/month`, lines: [{ label: 'Months to recover', after: Math.ceil(rec.amount / rec.emi) }, { label: 'Reason', after: rec.reason || '-' }] }),
};

// ---------- separation and full-and-final (FR-13, FR-04.8, FR-04.9) ----------
/** Salary up to the last working day is not here: that month's regular run pays it (see population). */
export function ffCompute(sep) {
  const e = db.get('employee', sep.employee); const lines = []; const lwd = sep.lwd || today(); const st = db.get('structure', e.structure);
  const basic = breakup(st, e.ctc).filter(c => c.wage).reduce((s, c) => s + c.amount, 0);
  for (const t of db.find('leave_type', t => t.encashable && t.active !== false)) { const b = balance(e.id, t.id, +lwd.slice(0, 4)); if (b.remaining > 0) lines.push({ name: `${t.name} encashment (${b.remaining} days)`, amount: r0((basic / 26) * b.remaining) }); }
  const years = diffDays(e.joining || lwd, lwd) / 365.25; const g = S('gratuity', { min_years: 5, fixed_term_min_years: 1, days_per_year: 15, divisor: 26 });
  const eligible = e.employee_type === 'fixed_term' ? years >= g.fixed_term_min_years : years >= g.min_years; // FR-04.8 pro-rata for fixed-term staff after one year
  if (eligible) lines.push({ name: `Gratuity (${years.toFixed(1)} years${e.employee_type === 'fixed_term' ? ', fixed-term pro rata' : ''})`, amount: r0((basic * g.days_per_year * (e.employee_type === 'fixed_term' ? years : Math.round(years))) / g.divisor) });
  for (const l of db.find('loan', l => l.employee === e.id && l.state === 'active' && l.balance > 0)) lines.push({ name: 'Loan balance recovered', amount: -l.balance });
  if (sep.waiver === false && sep.short_days > 0) lines.push({ name: `Notice shortfall (${sep.short_days} days)`, amount: -r0((basic / 26) * sep.short_days) });
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}
function ffDue(lwd) { let d = lwd, n = S('ff.due_working_days', 2); while (n > 0) { d = addDays(d, 1); if (db.dow(d) !== 0) n--; } return d; }
hooks.separation = {
  beforeSave(rec, old, ctx, raw) {
    const e = db.get('employee', rec.employee);
    if (!old) {
      if (!['probation', 'confirmed', 'on_hold'].includes(e?.state)) fail('This employee is not in active service');
      if (db.one('separation', s => s.employee === e.id && !['withdrawn', 'ff_paid'].includes(s.state) && s.active !== false)) fail('A separation is already in progress');
      const resigned = rec.resigned_on || today(); const nd = rec.notice_days ?? e.notice_days ?? 30; const lwd = rec.lwd || addDays(resigned, nd);
      return { resigned_on: resigned, notice_days: nd, lwd, short_days: Math.max(0, nd - diffDays(resigned, lwd)), ff_due: ffDue(lwd), clearances: ['Department', 'IT', 'Finance', 'Assets'].map(area => ({ area, done: false })), rehire_eligible: rec.rehire_eligible ?? true };
    }
    if (rec.lwd !== old.lwd) return { ff_due: ffDue(rec.lwd), short_days: Math.max(0, (rec.notice_days || 0) - diffDays(rec.resigned_on, rec.lwd)) };
  },
  guard: {
    compute_ff(rec) {
      const open = (rec.clearances || []).filter(c => !c.done).map(c => c.area); if (open.length) fail(`Clearance still open: ${open.join(', ')}`);
      const out = db.find('asset', a => a.employee === rec.employee && a.state === 'issued'); if (out.length) fail(`${out.length} asset${out.length > 1 ? 's are' : ' is'} still with the employee: ${out.map(a => a.name).join(', ')}`);
      const ff = ffCompute(rec); return { ff_amount: ff.total, ff_lines: ff.lines };
    },
  },
  onState(rec, old, ctx) {
    const e = db.get('employee', rec.employee);
    if (rec.state === 'accepted') { // notice starts (PRD 8.2)
      db.update('employee', e.id, { lwd: rec.lwd, departure_reason: rec.reason, rehire_eligible: rec.rehire_eligible });
      if (['probation', 'confirmed', 'on_hold'].includes(e.state)) setState(SYSTEM, 'employee', e.id, 'notice', `Last working day ${dmy(rec.lwd)}`);
      const plan = db.get('plan', rec.plan) || db.one('plan', p => p.kind === 'offboarding' && p.active !== false); if (plan) launchPlan(SYSTEM, db.get('employee', e.id), plan);
    }
    if (rec.state === 'withdrawn' && e.state === 'notice') { db.update('employee', e.id, { lwd: null }); setState(SYSTEM, 'employee', e.id, 'confirmed', 'Resignation withdrawn'); }
    if (rec.state === 'ff_paid') { // FR-13.4 letters, FR-13.5 access
      for (const kind of ['relieving', 'experience']) { const t = db.one('template', x => x.kind === kind && x.state === 'published'); if (t) issueLetter(SYSTEM, db.get('employee', e.id), t); }
      for (const l of db.find('loan', l => l.employee === e.id && l.state === 'active')) db.update('loan', l.id, { balance: 0, state: 'closed' });
      if (db.get('employee', e.id).state === 'notice' && rec.lwd <= today()) setState(SYSTEM, 'employee', e.id, 'separated', 'Full-and-final settled');
    }
  },
  compute: (rec, ctx, full) => (full ? { _ff_overdue: !['ff_paid', 'withdrawn'].includes(rec.state) && rec.ff_due < today(), _ff_lines: rec.ff_lines } : { _ff_overdue: !['ff_paid', 'withdrawn'].includes(rec.state) && rec.ff_due < today() }),
  approvalInfo: rec => ({ summary: `Resignation, last working day ${dmy(rec.lwd)}`, lines: [{ label: 'Reason', after: String(rec.reason).replace(/_/g, ' ') }, { label: 'Notice', after: `${rec.notice_days} days${rec.short_days ? `, ${rec.short_days} short` : ''}` }] }),
};
/** FR-13.7 departure wizard (HR-initiated): skips the resignation approval. */
rpc.depart = (ctx, { employee, reason, lwd, waiver, plan, archive, note }) => {
  need(ctx, 'ho', 'hh'); if (Number(employee) === ctx.emp && !ctx.su) fail('You cannot start your own separation here', 403);
  if (!reason || !lwd) fail('Choose a reason and the last working day');
  const sep = create(SYSTEM, 'separation', { employee: Number(employee), reason, lwd, waiver: !!waiver, resigned_on: today(), note, state: 'accepted' });
  db.update('separation', sep.id, { plan: plan ? Number(plan) : null, archive_user: !!archive, created_by: ctx.user.id });
  db.audit(ctx.user, 'departure', 'employee', employee, `${reason}, LWD ${lwd}`);
  hooks.separation.onState(db.get('separation', sep.id), 'submitted', ctx);
  return sep;
};
rpc.clearance = (ctx, { id, area, done }) => {
  need(ctx, 'ho', 'hh', 'pf', 'sa', 'dm'); const s = db.get('separation', id) || fail('Not found', 404);
  db.update('separation', id, { clearances: s.clearances.map(c => (c.area === area ? { ...c, done: !!done, by: ctx.user.name, at: now() } : c)) });
  post(ctx, 'separation', id, 'track', `${area} clearance ${done ? 'completed' : 'reopened'}`); return { ok: true };
};
rpc.ffDue = ctx => { need(ctx, 'pf', 'hh', 'ho'); return db.find('separation', s => !['ff_paid', 'withdrawn'].includes(s.state) && s.active !== false).map(s => ({ id: s.id, name: display('employee', s.employee), lwd: s.lwd, ff_due: s.ff_due, state: s.state, overdue: s.ff_due < today() })); };
