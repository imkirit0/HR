// One-off (30 Dec 2026): reporting lines for the organisation chart, as decided by the owner.
//   node --env-file=.env.local scripts/set-org-chart.mjs                 rehearse on an in-memory copy of the live data, change nothing
//   node --env-file=.env.local scripts/set-org-chart.mjs --apply         rehearse, then apply and write the undo file
//   node --env-file=.env.local scripts/set-org-chart.mjs --undo <file>   put back what the undo file recorded
// People are given by employee record id. Nobody who already has a manager is moved, except where REPORTS names them.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';

const COO = 62018, ED = 62058, GM = 62050;
// placeholder records from the device import become confirmed staff; joining date and logins are left as they are
const ACTIVATE = { [COO]: 'Chief Operating Officer', [ED]: 'Executive Director', [GM]: 'General Manager' };
const HEADS = { 'Academics & Admissions': 62024, Operations: 62106, Materials: 62104, 'Digital Marketing': 62206, 'GOBS Bank': 62172, Marketing: 62086, 'Finance & Accounts': 62046, 'Human Resources': 62068, Administration: 62048,
  'Technical Support': 62016, Development: 62034, 'Global Campus': 62084 }; // the last three were set earlier and are only checked here
const REPORTS = { 62024: COO, 62106: COO, 62104: COO, 62016: COO, // academics, operations, materials, technical
  62206: ED, 62172: ED, 62086: ED, 62034: ED, 62054: ED, // digital marketing, GOBS Bank, marketing, development, expansion
  62046: GM, 62068: GM, 62048: GM }; // finance, human resources, administration
const TOP = [COO, ED, GM, 62084]; // nobody above them yet: the CMD has no record, and Global Campus stands apart
const UNDO_FILE = 'supabase/rollbacks/20261230_org_chart.undo.json';

const argv = process.argv.slice(2), apply = argv.includes('--apply'), undoFile = argv.includes('--undo') ? argv[argv.indexOf('--undo') + 1] : null;
const here = e => e && e.active !== false && !['separated', 'withdrawn', 'pre_joining'].includes(e.state);
const staff = () => db.find('employee', here);
const snapshot = () => JSON.stringify([db.all('department'), db.all('employee')]);
const nm = id => db.get('employee', id)?.name ?? `#${id}`;
const view = () => { const s = staff(); return { staff: s.length, reportsTo: Object.fromEntries(Object.entries(s.reduce((t, e) => (e.manager ? ((t[e.manager] = (t[e.manager] || 0) + 1), t) : t), {})).map(([id, n]) => [nm(id), n])), top: s.filter(e => !e.manager).map(e => e.name) }; };

function build() {
  const undo = [], set = (model, id, patch) => {
    const old = db.get(model, id); assert.ok(old, `${model} ${id} not found`);
    const diff = Object.fromEntries(Object.entries(patch).filter(([k, v]) => JSON.stringify(old[k] ?? null) !== JSON.stringify(v)));
    if (!Object.keys(diff).length) return;
    undo.push({ model, id, was: Object.fromEntries(Object.keys(diff).map(k => [k, k in old ? old[k] : '(absent)'])) }); db.update(model, id, diff);
  };
  const kozhikode = db.find('location', l => l.active !== false); assert.equal(kozhikode.length, 1, 'expected exactly one active location');
  for (const [id, title] of Object.entries(ACTIVATE)) { const e = db.get('employee', Number(id)); assert.equal(e?.state, 'pre_joining', `${id} is not a placeholder any more`); set('employee', e.id, { state: 'confirmed', active: true, job_title: title, location: kozhikode[0].id, employee_type: 'permanent', tags: ['G-TEC Education'] }); }
  for (const id of [...Object.values(HEADS), ...Object.keys(REPORTS).map(Number), ...Object.values(REPORTS)]) assert.ok(here(db.get('employee', id)), `employee ${id} not found or not active`);
  for (const [id, boss] of Object.entries(REPORTS)) set('employee', Number(id), { manager: boss });
  const fixed = new Set([...TOP, ...Object.keys(REPORTS).map(Number)]);
  for (const [name, head] of Object.entries(HEADS)) {
    const d = db.find('department', x => x.active !== false && x.name === name); assert.equal(d.length, 1, `expected one active department named "${name}"`);
    set('department', d[0].id, { manager: head });
    for (const e of db.find('employee', x => x.department === d[0].id && here(x) && x.id !== head && !fixed.has(x.id) && !x.manager)) set('employee', e.id, { manager: head });
  }
  for (const e of staff()) { const seen = new Set(); for (let m = e; m?.manager; m = db.get('employee', m.manager)) { assert.ok(!seen.has(m.id), `reporting loop at ${m.id}`); seen.add(m.id); assert.ok(here(db.get('employee', m.manager)), `${m.id} reports to someone who is not active staff`); } }
  db.audit(null, 'update', 'employee', null, `Organisation chart set: ${undo.length} records changed (3 leaders activated, department heads, reporting lines)`);
  return undo;
}
// '(absent)' puts the record back without the field at all, so the undo is exact
function putBack(undo) { for (const u of [...undo].reverse()) db.update(u.model, u.id, Object.fromEntries(Object.entries(u.was).map(([k, v]) => [k, v === '(absent)' ? undefined : v]))); db.audit(null, 'update', 'employee', null, 'Organisation chart put back from the undo file'); }

if (undoFile) {
  const undo = JSON.parse(fs.readFileSync(undoFile, 'utf8'));
  await db.withStore(() => { putBack(undo); console.log('now:', view()); });
  console.log(`Put back ${undo.length} changes.`); process.exit(0);
}
await db.withStore(() => {}); // read only: pulls the snapshot
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory';
Object.assign(globalThis.__hrms, { last: 0, epoch: 0 }); // keep the copy when the in-memory backend answers its first pull
const before = await db.withStore(() => ({ snap: snapshot(), view: view() }));
const undo = await db.withStore(build);
const after = await db.withStore(view);
await db.withStore(() => putBack(undo));
assert.equal(await db.withStore(snapshot), before.snap, 'rehearsal: undo did not restore the original data');
assert.equal(after.staff, before.view.staff + 3, 'rehearsal: expected exactly three more active staff');
console.log('rehearsal:', undo.length, 'records change. before:', { staff: before.view.staff, withoutManager: before.view.top.length }, '\nafter:', after, '\nundo restored the copy exactly');
if (!apply) { console.log('Nothing was changed. Add --apply to run it on the database.'); process.exit(0); }
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
await db.withStore(() => { const u = build(); fs.writeFileSync(UNDO_FILE, JSON.stringify(u, null, 1)); return u; }); // undo file is on disk before the save is sent
db.resetStore();
const end = await db.withStore(view);
console.log('database now:', { staff: end.staff, top: end.top, managers: Object.keys(end.reportsTo).length });
console.log(`Applied. Undo: node --env-file=.env.local scripts/set-org-chart.mjs --undo ${UNDO_FILE}`);
