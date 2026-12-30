// One-off (30 Dec 2026): staff tagged "G-TEC Global Campus" go into the Global Campus department.
//   node --env-file=.env.local scripts/move-global-campus.mjs                 rehearse on an in-memory copy of the live data, change nothing
//   node --env-file=.env.local scripts/move-global-campus.mjs --apply         rehearse, then apply and write the undo file
//   node --env-file=.env.local scripts/move-global-campus.mjs --undo <file>   put back what the undo file recorded
// Run after regroup-departments.mjs; to go back, undo this one first, then that one.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';

const TAG = 'G-TEC Global Campus', DEPT = 'Global Campus', UNDO_FILE = 'supabase/rollbacks/20261230_move_global_campus.undo.json';
const argv = process.argv.slice(2), apply = argv.includes('--apply'), undoFile = argv.includes('--undo') ? argv[argv.indexOf('--undo') + 1] : null;
const counts = () => Object.fromEntries(db.find('department', d => d.active !== false).map(d => [d.name, db.find('employee', e => e.department === d.id).length]));
const snapshot = () => JSON.stringify(db.all('employee').map(e => [e.id, e.department]));

function move() {
  const d = db.find('department', x => x.active !== false && x.name === DEPT); assert.equal(d.length, 1, `expected one active department named "${DEPT}"`);
  const who = db.find('employee', e => (e.tags || []).includes(TAG) && e.department !== d[0].id);
  const undo = who.map(e => ({ model: 'employee', id: e.id, was: { department: e.department ?? null } }));
  for (const e of who) db.update('employee', e.id, { department: d[0].id });
  db.audit(null, 'update', 'department', d[0].id, `Moved ${who.length} staff tagged "${TAG}" into ${DEPT}`);
  return undo;
}
function putBack(undo) { for (const u of [...undo].reverse()) db.update(u.model, u.id, u.was); db.audit(null, 'update', 'department', null, `Move of staff tagged "${TAG}" put back from the undo file`); }

if (undoFile) {
  const undo = JSON.parse(fs.readFileSync(undoFile, 'utf8'));
  await db.withStore(() => { putBack(undo); console.log('after undo:', counts()); });
  console.log(`Put back ${undo.length} changes.`); process.exit(0);
}
await db.withStore(() => {}); // read only: pulls the snapshot
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory';
Object.assign(globalThis.__hrms, { last: 0, epoch: 0 }); // keep the copy when the in-memory backend answers its first pull
const before = await db.withStore(() => ({ snap: snapshot(), counts: counts() }));
const undo = await db.withStore(move);
const after = await db.withStore(counts);
await db.withStore(() => putBack(undo));
assert.equal(await db.withStore(snapshot), before.snap, 'rehearsal: undo did not restore the original data');
assert.ok(undo.length > 0, 'rehearsal found nobody to move');
const diff = c => Object.fromEntries(Object.entries(c).filter(([k, v]) => v !== before.counts[k]).map(([k, v]) => [k, `${before.counts[k]} to ${v}`]));
console.log('rehearsal:', undo.length, 'staff move;', diff(after), '; undo restored the copy exactly');
if (!apply) { console.log('Nothing was changed. Add --apply to run it on the database.'); process.exit(0); }
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
const done = await db.withStore(() => { const u = move(); fs.writeFileSync(UNDO_FILE, JSON.stringify(u, null, 1)); return u; }); // undo file is on disk before the save is sent
db.resetStore();
console.log('database now:', diff(await db.withStore(counts)));
console.log(`Applied ${done.length} changes. Undo: node --env-file=.env.local scripts/move-global-campus.mjs --undo ${UNDO_FILE}`);
