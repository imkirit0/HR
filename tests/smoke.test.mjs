// Every list, record and screen endpoint must answer for every role: either data or a clean
// permission error, never an unexpected exception. Also checks role boundaries from PRD 4.3.
process.env.HRMS_BACKEND = 'memory';
process.env.HRMS_NOW = '2026-11-16T16:03:00';
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
const db = await import('../lib/server/db.js');
const E = await import('../lib/server/engine.js');
const { M } = await import('../lib/server/models.js');
const { rpc, handle } = await import('../lib/server/api.js');
const { seedAll } = await import('../lib/server/seed.js');
const { portal } = await import('../lib/server/ops.js');
const { devicePush } = await import('../lib/server/hr.js');

const S = fn => db.withStore(fn);
const as = name => E.mkctx(db.one('user', u => u.name.startsWith(name)));
before(async () => { await db.reserve(12000); await S(() => seedAll()); });
const USERS = ['Neha', 'Priya', 'Rahul', 'Fathima', 'Sneha', 'Rajesh', 'Meera', 'Divya', 'Anjali', 'Anil', 'Deepak', 'Anaswer'];
const SCREENS = { home: {}, ess: {}, myTimeOff: {}, teamLeave: {}, dayView: {}, exceptions: {}, visitorsToday: {}, wall: {}, nineBox: {}, exitTrends: {}, myNotices: {}, myConsents: {}, dataInventory: {}, departments: {}, orgChart: {}, searchPanel: {}, overrides: {}, ffDue: {}, wageCompliance: {}, reconcile: {}, yearEnd: {}, myActivities: {}, notifications: {}, myDay: {},
  skillSearch: { skill: 'Python' }, taxCertificate: { tax_year: '2026-27' }, search: { q: 'rah' }, names: { model: 'employee', q: 'a' }, budgetCheck: { category: 'travel' }, activityBoard: { model: 'employee' },
  dashboard: [{ kind: 'management' }, { kind: 'hr' }, { kind: 'payroll' }, { kind: 'recruitment' }, { kind: 'team' }] };

test('no endpoint throws an unexpected error for any role', () => S(async () => {
  let calls = 0; const bad = [];
  const tryIt = async (who, label, fn) => { calls++; try { await fn(); } catch (e) { if (!e.status) bad.push(`${who} ${label}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } };
  for (const who of USERS) {
    const ctx = as(who);
    await tryIt(who, 'me', () => handle(ctx, 'GET', ['me']));
    for (const model of Object.keys(M)) {
      if (M[model].access === '') continue;
      let rows = [];
      await tryIt(who, `list ${model}`, async () => { rows = (await handle(ctx, 'GET', ['r', model], { limit: 50 })).rows; });
      if (rows[0]) await tryIt(who, `read ${model}`, () => handle(ctx, 'GET', ['r', model, String(rows[0].id)]));
      if (rows[0] && M[model].chatter) await tryIt(who, `thread ${model}`, () => handle(ctx, 'GET', ['thread', model, String(rows[0].id)]));
      if (rows[0]) await tryIt(who, `approval ${model}`, () => handle(ctx, 'GET', ['approvals', 'for', model, String(rows[0].id)]));
    }
    for (const [fn, args] of Object.entries(SCREENS)) for (const a of [].concat(args)) await tryIt(who, `x/${fn}`, () => handle(ctx, 'POST', ['x', fn], {}, a));
    await tryIt(who, 'inbox', () => handle(ctx, 'GET', ['approvals', 'inbox'])); await tryIt(who, 'mine', () => handle(ctx, 'GET', ['approvals', 'mine']));
    const run = db.one('payroll_run', r => r.state === 'review'); await tryIt(who, 'payrollRun', () => handle(ctx, 'POST', ['x', 'payrollRun'], {}, { id: run.id }));
    const slip = db.all('payslip')[0]; await tryIt(who, 'payslip', () => handle(ctx, 'POST', ['x', 'payslip'], {}, { id: slip.id }));
    await tryIt(who, 'employeeSummary', () => handle(ctx, 'POST', ['x', 'employeeSummary'], {}, { id: db.one('employee', e => e.name.startsWith('Rahul')).id }));
    await tryIt(who, 'export', () => handle(ctx, 'POST', ['x', 'export'], {}, { model: 'employee' }));
  }
  assert.deepEqual(bad, [], bad.join('\n'));
  assert.ok(calls > 1500, `only ${calls} calls`);
}));

test('role boundaries (PRD 4.3)', () => S(async () => {
  const deny = async (who, fn, args = {}) => { await assert.rejects(async () => handle(as(who), 'POST', ['x', fn], {}, args), e => e.status === 403 || e.status === 404, `${who} should not reach ${fn}`); };
  await deny('Rahul', 'dashboard', { kind: 'hr' }); await deny('Rahul', 'dataInventory'); await deny('Rahul', 'audit'); await deny('Anjali', 'exitTrends'); await deny('Neha', 'bankFile', { id: db.all('payroll_run')[0].id });
  await deny('Priya', 'payslip', { id: db.one('payslip', p => p.employee !== as('Priya').emp).id }); await deny('Divya', 'depart', { employee: 1, reason: 'x', lwd: '2026-12-01' }); await deny('Sneha', 'userSave', { name: 'x' });
  const reception = as('Anjali'); // reception / security: visitors only, no HR or payroll data
  for (const m of ['leave', 'payroll_run', 'candidate', 'case', 'exit_feedback', 'loan', 'trip']) assert.equal((await handle(reception, 'GET', ['r', m])).rows.filter(r => r.employee !== reception.emp).length, 0, m);
  assert.equal((await handle(reception, 'GET', ['r', 'visit'])).rows.length > 0, true);
  const mgmt = await handle(as('Anil'), 'GET', ['r', 'employee', String(db.one('employee', e => e.name.startsWith('Rahul')).id)]); // management: work fields only
  assert.equal(mgmt.ctc, undefined); assert.equal(mgmt.pan, undefined); assert.equal(mgmt.dob, undefined);
  const pay = await handle(as('Sneha'), 'GET', ['r', 'employee', String(db.one('employee', e => e.name.startsWith('Rahul')).id)]); // payroll: bank and statutory, not private details
  assert.ok(pay.ctc > 0); assert.match(pay.bank_account, /^••••/); assert.equal(pay.dob, undefined); assert.equal(pay.private_address, undefined);
  const c = E.create(as('Rahul'), 'case', { name: 'Workplace concern', kind: 'grievance', description: 'Test' }); // confidential cases: owner + case team only
  assert.equal((await handle(as('Neha'), 'GET', ['r', 'case'])).rows.length, 0); assert.equal((await handle(as('Anaswer'), 'GET', ['r', 'case'])).rows.length, 0);
  assert.equal((await handle(as('Meera'), 'GET', ['r', 'case'])).rows.length, 1); assert.equal((await handle(as('Rahul'), 'GET', ['r', 'case', String(c.id)])).name, 'Workplace concern');
  const s = E.create(as('Rahul'), 'suggestion', { name: 'More water coolers', anonymous: true }); assert.equal(db.get('suggestion', s.id).employee, undefined); assert.equal(db.get('suggestion', s.id).created_by, null); // FR-09.7
}));

test('everyday flows through the API: leave, check-in, expense, visitor, ticket, portal, device push', () => S(async () => {
  const rahul = as('Rahul'), H = (ctx, m, p, b) => handle(ctx, m, p, {}, b);
  const lt = db.one('leave_type', t => t.code === 'SL').id;
  const l = await H(rahul, 'POST', ['r', 'leave'], { type: lt, from: '2026-12-09', to: '2026-12-09', unit: 'first_half', reason: 'Doctor' }); assert.equal(l.days, 0.5); assert.deepEqual(l._can.actions.sort(), ['cancel', 'submit']);
  assert.equal((await H(rahul, 'POST', ['r', 'leave', String(l.id), 'do', 'submit'], {})).state, 'to_approve');
  await H(as('Priya'), 'POST', ['approvals', 'decide'], { id: db.one('approval', a => a.record === l.id).id, decision: 'approve' }); assert.equal(db.get('leave', l.id).state, 'approved'); // half day: single step
  const p1 = await H(rahul, 'POST', ['x', 'punch'], {}); const p2 = await H(rahul, 'POST', ['x', 'punch'], {}); assert.notEqual(p1.point, p2.point);
  const k = await H(as('Anjali'), 'POST', ['x', 'kioskPunch'], { code: db.one('employee', e => e.name.startsWith('Midhun')).kiosk_pin }); assert.equal(k.name, 'Midhun K'); await assert.rejects(async () => H(rahul, 'POST', ['x', 'kioskPunch'], { code: '1' }), /permission/);
  const f = as('Fathima'); const trip = db.one('trip', t => t.employee === f.emp && t.state === 'in_progress');
  const x1 = await H(f, 'POST', ['r', 'expense'], { trip: trip.id, date: '2026-11-16', kind: 'food', amount: 900, name: 'Team dinner' }); assert.deepEqual(x1.flags.sort(), ['missing_receipt', 'over_limit']);
  const x2 = await H(f, 'POST', ['r', 'expense'], { trip: trip.id, date: '2026-11-16', kind: 'mileage', km: 40 }); assert.equal(x2.amount, 360);
  const w = (await H(f, 'GET', ['r', 'trip', String(trip.id)]))._wallet; assert.equal(w.advance, 5000); assert.equal(w.spent, 3390 + 900 + 360); assert.equal(w.balance, 5000 - w.spent);
  const v = await H(as('Anjali'), 'POST', ['r', 'visit'], { name: 'Walk In', host: rahul.emp, date: '2026-11-16', walk_in: true, purpose: 'Enquiry' }); assert.equal(v.state, 'awaiting_host');
  const v2 = await H(rahul, 'POST', ['r', 'visit', String(v.id), 'do', 'approve'], {}); assert.equal(v2.state, 'checked_in'); assert.match(v2.pass_code, /^[A-Z0-9]{6}$/);
  const t = await H(rahul, 'POST', ['r', 'ticket'], { name: 'Payslip question', category: 'payroll' }); assert.ok(t.sla_due); assert.equal(t.state, 'new');
  await H(rahul, 'POST', ['thread', 'ticket', String(t.id)], { kind: 'message', body: 'Please check my LWP days' }); assert.equal((await H(rahul, 'GET', ['thread', 'ticket', String(t.id)])).messages[0].body, 'Please check my LWP days');
  const offer = db.one('offer', o => o.state === 'in_approval'); await H(as('Meera'), 'POST', ['approvals', 'decide'], { id: db.one('approval', a => a.record === offer.id).id, decision: 'approve' }); assert.equal(db.get('offer', offer.id).state, 'approved');
  const sent = await H(as('Divya'), 'POST', ['r', 'offer', String(offer.id), 'do', 'send'], {}); assert.equal(sent.state, 'sent'); assert.equal(sent.token, undefined); // the link token is never sent to the browser
  const tok = db.get('offer', offer.id).token; assert.throws(() => portal('nope'), /not valid/); assert.throws(() => portal(tok, { action: 'accept' }), /privacy notice/);
  const pr = portal(tok, { action: 'change', note: 'Could the joining date move by a week?' }); assert.equal(pr.offer.state, 'change_requested');
  const rev = await H(as('Divya'), 'POST', ['r', 'offer', String(offer.id), 'do', 'revise'], {}); assert.equal(rev.state, 'withdrawn'); const v2o = db.one('offer', o => o.previous === offer.id); assert.equal(v2o.version, 2); assert.equal(v2o.state, 'draft');
  const dev = db.one('device', d => d.name === 'Kochi main entry'); const r = devicePush(dev.key, [{ user_id: '110', at: '2026-11-16T15:59:00' }, { user_id: '110', at: '2026-11-16T15:59:00' }, { user_id: '999', at: '2026-11-16T16:00:00' }]);
  assert.deepEqual(r, { saved: 2, duplicates: 1, unmapped: 1 }); assert.throws(() => devicePush('wrong', []), /Unknown device/);
  const sep = db.one('separation', s => s.state === 'accepted'); assert.equal(db.get('employee', sep.employee).state, 'notice'); assert.ok(sep.ff_due > sep.lwd);
  await assert.rejects(async () => H(as('Sneha'), 'POST', ['r', 'separation', String(sep.id), 'do', 'compute_ff'], {}), /not possible|Clearance/);
}));
