// One regression test per finding of the audit of 22 December 2026 that the rules engine can show.
process.env.HRMS_BACKEND = 'memory';
process.env.HRMS_NOW = '2026-11-16T16:03:00';
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
const db = await import('../lib/server/db.js');
const E = await import('../lib/server/engine.js');
const { rpc } = await import('../lib/server/api.js');
const { seedAll } = await import('../lib/server/seed.js');
const hr = await import('../lib/server/hr.js');
const pay = await import('../lib/server/payroll.js');
const { csvCell, csvValue } = await import('../lib/csv.js');

const S = fn => db.withStore(fn);
const as = name => E.mkctx(db.one('user', u => u.name.startsWith(name)));
const emp = name => db.one('employee', e => e.name.startsWith(name));
const type = code => db.one('leave_type', t => t.code === code);
const amt = (slip, code) => slip.lines.filter(l => l.code === code).reduce((s, l) => s + l.amount, 0);
let n = 0;
const person = (o = {}) => db.insert('employee', { name: `Audited ${++n}`, state: 'confirmed', active: true, joining: '2020-01-01', ctc: 600000, structure: db.one('structure', s => s.name.startsWith('Standard')).id, shift: emp('Aisha').shift, location: emp('Aisha').location, ...o });
const file = (by, o = {}) => db.insert('attachment', { name: 'medical.pdf', by, active: true, ...o });
const slip = (e, period, o = {}) => db.insert('payslip', { ...pay.computePayslip(e, period), run: null, published: true, active: true, ...o });
const at = async (t, fn) => { const was = process.env.HRMS_NOW; process.env.HRMS_NOW = t; try { return await fn(); } finally { process.env.HRMS_NOW = was; } };
before(async () => { await db.reserve(20000); await S(() => seedAll()); });

test('1 a file field takes only a file its user can open', () => S(() => {
  const rahul = as('Rahul'), hrFile = file(as('Meera').user.id), own = file(rahul.user.id), claim = receipt => E.create(rahul, 'expense', { date: '2026-11-10', kind: 'food', amount: 100, receipt });
  assert.throws(() => claim(hrFile.id), /upload the file again/); assert.throws(() => claim(99999999), /upload the file again/);
  const x = claim(own.id); assert.equal(db.get('attachment', own.id).record, x.id);
  assert.throws(() => E.write(rahul, 'expense', x.id, { receipt: hrFile.id }), /upload the file again/); E.write(rahul, 'expense', x.id, { receipt: own.id, amount: 120 });
  assert.equal(E.canOpenFile(rahul, db.get('attachment', hrFile.id)), false);
}));
test('2 files go on a record only from its owner and those who handle it', () => S(() => {
  const neha = emp('Neha'), rahul = as('Rahul'); assert.throws(() => E.read(rahul, 'employee', neha.id), /not found or not accessible/); // staff see only their own record
  assert.throws(() => E.mayAttach(rahul, 'employee', neha.id), /not found/i); assert.throws(() => E.thread(rahul, 'employee', neha.id), /not found/i);
  assert.throws(() => E.mayAttach(rahul, 'nonsense', 1), /not found/); assert.throws(() => E.mayAttach(rahul, 'employee', null), /not found/);
  E.mayAttach(as('Meera'), 'employee', neha.id); E.mayAttach(rahul, 'employee', rahul.emp);
}));
test('5 records keep the order they were created in', () => S(() => {
  const a = db.insert('order_test', { v: 1 }), b = db.insert('order_test', { v: 2 }); db.remove('order_test', a.id); assert.deepEqual(db.all('order_test').map(r => r.id), [b.id]);
  const ids = [...Array(3)].map(() => db.insert('order_test', {}).id); assert.deepEqual(db.all('order_test').map(r => r.id), [b.id, ...ids]);
}));
test('5 a failed request leaves order and punch dates as they were', async () => {
  let first, ids; await S(() => { first = db.insert('order_test2', {}); db.insert('order_test2', {}); ids = db.all('order_test2').map(r => r.id); });
  const p = await S(() => db.insert('punch', { employee: 1, at: '2001-01-01T09:00:00' }));
  await assert.rejects(S(() => { db.remove('order_test2', first.id); db.update('punch', p.id, { at: '2001-01-02T09:00:00' }); throw new Error('stop'); }), /stop/);
  await S(() => { assert.deepEqual(db.all('order_test2').map(r => r.id), ids); assert.equal(db.punchesOn(['2001-01-01']).length, 1); assert.equal(db.punchesOn(['2001-01-02']).length, 0); db.remove('punch', p.id); assert.equal(db.punchesOn(['2001-01-01']).length, 0); });
});
test('6 archived leave and overtime do not reach the payslip, and a paid month is closed to archiving', () => S(() => {
  const m = as('Meera'), e = person(), lwp = db.one('leave_type', t => t.paid === false);
  const leave = db.insert('leave', { employee: e.id, type: lwp.id, from: '2026-11-03', to: '2026-11-04', unit: 'full', days: 2, state: 'approved', active: true }), ot = db.insert('overtime', { employee: e.id, date: '2026-11-05', hours: 2, state: 'approved', active: true });
  const was = pay.computePayslip(e, '2026-11'); assert.equal(was.lwp, 2); assert.ok(amt(was, 'OT') > 0);
  E.archive(m, 'leave', leave.id); E.archive(m, 'overtime', ot.id);
  const now = pay.computePayslip(e, '2026-11'); assert.equal(now.lwp, 0); assert.equal(amt(now, 'OT'), 0);
  slip(e, '2026-11'); assert.throws(() => E.archive(m, 'leave', leave.id, true), /already has a payslip/); assert.throws(() => E.archive(m, 'overtime', ot.id, true), /already has a payslip/);
}));
test('7 terminal IDs, PINs and badges belong to one current person', () => S(() => {
  const m = as('Meera'), leaver = person({ device_user_id: '7001', kiosk_pin: '4321', state: 'separated', lwd: '2026-10-31' }), other = person({ badge_id: '5555' });
  const make = o => E.create(m, 'employee', { name: `Newcomer ${++n}`, joining: '2026-11-02', ...o });
  const now = make({ device_user_id: '7001', kiosk_pin: '4321' }); db.update('employee', now.id, { state: 'probation' });
  assert.throws(() => make({ device_user_id: '7001' }), /already used by/); assert.throws(() => make({ kiosk_pin: '4321' }), /already used by/); assert.throws(() => make({ kiosk_pin: '5555' }), /already used by/);
  assert.throws(() => E.write(m, 'employee', other.id, { kiosk_pin: '4321' }), /already used by/); assert.throws(() => E.act(m, 'employee', leaver.id, 'rehire', { reason: 'back' }), /already used by/);
  db.insert('device', { name: 'Gate', key: 'k7', location: emp('Aisha').location, point: 'both', active: true });
  hr.devicePush('k7', [{ user_id: '7001', at: '2026-11-10T09:00:00' }, { user_id: '7001', at: '2026-10-20T09:00:00' }]);
  assert.deepEqual(['2026-11-10', '2026-10-20'].map(d => db.punchesOn([d]).find(p => p.device_user_id === '7001').employee), [now.id, leaver.id]); // late punches still belong to the leaver
  assert.equal(hr.devicePush('k7', [{ user_id: '7001', at: '2026-11-10T09:00:00' }]).duplicates, 1);
}));
test('8 overtime does not end ESI, a raise ends it only with the contribution period, a short month does not start it', () => S(() => {
  const e = person({ ctc: 246000, esi_applicable: true }); assert.equal(amt(pay.computePayslip(e, '2026-11'), 'ESI'), 154);
  db.insert('overtime', { employee: e.id, date: '2026-11-05', hours: 8, state: 'approved', active: true }); const s = pay.computePayslip(e, '2026-11'); assert.ok(s.gross > 21000); assert.equal(amt(s, 'ESI'), Math.round(s.gross * 0.0075));
  slip(e, '2026-11'); const raised = db.update('employee', e.id, { ctc: 300000 });
  assert.deepEqual(['2026-12', '2027-03', '2027-04'].map(p => amt(pay.computePayslip(raised, p), 'ESI') > 0), [true, true, false]);
  const late = person({ ctc: 480000, esi_applicable: true, joining: '2026-11-20' }), first = pay.computePayslip(late, '2026-11'); assert.ok(first.gross < 21000); assert.equal(amt(first, 'ESI'), 0);
}));
test('9 monthly leave keeps its quarter days', () => at('2026-08-15T10:00:00', () => S(() => {
  const e = person(), t = db.insert('leave_type', { name: 'Quarter', accrual_per_month: 1.25, active: true }); hr.accrue(); hr.accrue();
  assert.deepEqual(db.find('leave_alloc', a => a.employee === e.id && a.type === t.id).map(a => a.days), [1.25]); db.update('leave_type', t.id, { active: false });
})));
test('10 gratuity stops at the configured maximum', () => S(() => {
  const line = o => pay.ffCompute({ employee: person({ joining: '2000-01-01', ...o }).id, lwd: '2026-11-30', reason: 'retirement' }).lines.find(l => l.name.startsWith('Gratuity'));
  const top = line({ ctc: 4800000 }); assert.equal(top.amount, 2000000); assert.match(top.name, /limited to/); const low = line({ ctc: 600000 }); assert.ok(low.amount < 2000000); assert.doesNotMatch(low.name, /limited/);
}));
test('12 the home page reads only the punches of the day', () => S(() => {
  const e = person(); for (const [d, off] of [['2026-11-16T09:00:00'], ['2026-11-15T09:00:00'], ['2026-11-18T09:00:00', '2026-11-16T10:00:00']]) db.insert('punch', { employee: e.id, at: d, offline_at: off, active: true });
  assert.deepEqual(db.punchesOn(['2026-11-16', '2026-11-18']).filter(p => p.employee === e.id).map(p => p.at.slice(8, 10)), ['16', '18']); // each once, offline captures under both dates
}));
test('13 exported cells cannot start a formula, and numbers stay numbers', () => {
  assert.deepEqual(['=HYPERLINK("x")', '+cmd', '@a', '-500', '-12.5', '+91 98', 'plain', null].map(csvCell), ['"\'=HYPERLINK(""x"")"', '"\'+cmd"', '"\'@a"', '"-500"', '"-12.5"', '"\'+91 98"', '"plain"', '""']);
  assert.deepEqual(["'+91 98", "'quoted"].map(csvValue), ['+91 98', "'quoted"]);
});
test('14 the row limit holds for the import itself', () => S(() => {
  const rows = Array.from({ length: 1001 }, () => ({ name: 'x' })); for (const f of ['importPreview', 'importCommit']) assert.throws(() => rpc[f](as('Rahul'), { model: 'ticket', rows }), /at most 1,000/);
}));
