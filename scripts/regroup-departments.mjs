// One-off: regroup departments for the Kozhikode rollout (30 Dec 2026).
//   node --env-file=.env.local scripts/regroup-departments.mjs                 rehearse on an in-memory copy of the live data, change nothing
//   node --env-file=.env.local scripts/regroup-departments.mjs --apply         rehearse, then apply to the database and write the undo file
//   node --env-file=.env.local scripts/regroup-departments.mjs --undo <file>   put back exactly what the undo file recorded
// Departments are hidden (active: false), never deleted, so every step can be put back.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';

const RENAME = { Academics: 'Academics & Admissions', Technical: 'Technical Support' };
const MOVE = { Support: 'Technical', Sales: 'Digital Marketing' }; // staff of the first join the second (names as they are before renaming)
const HIDE = ['Admissions', 'Support', 'Product Wing', 'Career Services', 'Sales'];
const UNDO_FILE = 'supabase/rollbacks/20261230_regroup_departments.undo.json';

const argv = process.argv.slice(2), apply = argv.includes('--apply'), undoFile = argv.includes('--undo') ? argv[argv.indexOf('--undo') + 1] : null;
const active = () => db.find('department', d => d.active !== false);
const dept = name => { const d = active().filter(x => x.name === name); assert.equal(d.length, 1, `expected exactly one active department named "${name}", found ${d.length}`); return d[0]; };
const counts = () => Object.fromEntries(active().map(d => [d.name, db.find('employee', e => e.department === d.id).length]));
const snapshot = () => JSON.stringify([db.all('department'), db.all('employee').map(e => [e.id, e.department])]);

/** Makes the change on the current snapshot and returns what it replaced: [{ model, id, was: { field: old value } }]. */
function regroup() {
  const undo = [], set = (model, id, patch) => { const old = db.get(model, id); undo.push({ model, id, was: Object.fromEntries(Object.keys(patch).map(k => [k, old[k] ?? null])) }); db.update(model, id, patch); };
  const ids = Object.fromEntries([...Object.keys(RENAME), ...Object.entries(MOVE).flat(), ...HIDE].map(n => [n, dept(n).id])); // every name must exist before anything changes
  for (const [from, to] of Object.entries(MOVE)) for (const e of db.find('employee', x => x.department === ids[from])) set('employee', e.id, { department: ids[to] });
  for (const [from, to] of Object.entries(RENAME)) set('department', ids[from], { name: to });
  for (const n of HIDE) {
    assert.equal(db.find('employee', e => e.department === ids[n]).length, 0, `"${n}" still has staff, not hiding it`);
    assert.equal(db.find('department', d => d.active !== false && d.parent === ids[n]).length, 0, `"${n}" still has sub-departments, not hiding it`);
    set('department', ids[n], { active: false });
  }
  db.audit(null, 'update', 'department', null, `Regrouped departments: renamed ${Object.entries(RENAME).map(p => p.join(' to ')).join(', ')}; moved staff ${Object.entries(MOVE).map(p => p.join(' into ')).join(', ')}; hid ${HIDE.join(', ')}`);
  return undo;
}
/** Puts back what an undo list recorded, newest change first. Refuses if a record no longer exists. */
function putBack(undo) {
  for (const u of [...undo].reverse()) db.update(u.model, u.id, u.was);
  db.audit(null, 'update', 'department', null, 'Department regrouping of 30 Dec 2026 put back from the undo file');
}

if (undoFile) {
  const undo = JSON.parse(fs.readFileSync(undoFile, 'utf8'));
  await db.withStore(() => { console.log('before undo:', counts()); putBack(undo); console.log('after undo: ', counts()); });
  console.log(`Put back ${undo.length} changes.`);
  process.exit(0);
}

// 1. Rehearsal on a copy: load the live rows, then cut the store off from the database so nothing below can reach it.
await db.withStore(() => {}); // read only: pulls the snapshot
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory';
Object.assign(globalThis.__hrms, { last: 0, epoch: 0 }); // or the in-memory backend's first pull would be read as "database wiped" and empty the copy
const before = await db.withStore(() => ({ snap: snapshot(), counts: counts() }));
const undo = await db.withStore(regroup);
const after = await db.withStore(() => ({ snap: snapshot(), counts: counts() }));
await db.withStore(() => putBack(undo));
const restored = await db.withStore(snapshot);
assert.notEqual(after.snap, before.snap, 'rehearsal changed nothing');
assert.equal(restored, before.snap, 'rehearsal: undo did not restore the original data');
const total = c => Object.values(c).reduce((a, b) => a + b, 0);
assert.equal(total(after.counts), total(before.counts), 'rehearsal: staff count in departments changed');
console.log('before:', before.counts); console.log('after: ', after.counts);
console.log(`Rehearsal passed on a copy: ${undo.length} changes, and the undo restored the copy exactly.`);
if (!apply) { console.log('Nothing was changed. Add --apply to run it on the database.'); process.exit(0); }

// 2. The real thing, from a fresh snapshot.
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
const done = await db.withStore(() => { const u = regroup(); fs.writeFileSync(UNDO_FILE, JSON.stringify(u, null, 1)); return u; }); // undo file is on disk before the save is sent
db.resetStore();
console.log('database now:', await db.withStore(counts));
console.log(`Applied ${done.length} changes. To put them back: node --env-file=.env.local scripts/regroup-departments.mjs --undo ${UNDO_FILE}`);
