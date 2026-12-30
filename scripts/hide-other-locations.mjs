// One-off (30 Dec 2026): the rollout is the Kozhikode office only, so the other locations are hidden (active: false), not deleted.
//   node --env-file=.env.local scripts/hide-other-locations.mjs                 rehearse on an in-memory copy of the live data, change nothing
//   node --env-file=.env.local scripts/hide-other-locations.mjs --apply         rehearse, then apply and write the undo file
//   node --env-file=.env.local scripts/hide-other-locations.mjs --undo <file>   show them again
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';
import { M } from '../lib/server/models.js';

const KEEP = 'Kozhikode', UNDO_FILE = 'supabase/rollbacks/20261230_hide_other_locations.undo.json';
const argv = process.argv.slice(2), apply = argv.includes('--apply'), undoFile = argv.includes('--undo') ? argv[argv.indexOf('--undo') + 1] : null;
const names = () => db.find('location', l => l.active !== false).map(l => l.name);
const snapshot = () => JSON.stringify(db.all('location'));
// every field of every model that points at a location
const POINTERS = Object.entries(M).flatMap(([model, m]) => Object.values(m.fields).filter(f => f.type === 'm2o' && f.rel === 'location').map(f => [model, f.name]));

function hide() {
  assert.equal(db.find('location', l => l.active !== false && l.name === KEEP).length, 1, `expected one active location named "${KEEP}"`);
  assert.ok(POINTERS.length >= 3, 'found too few fields that point at a location: the model reading is wrong');
  const go = db.find('location', l => l.active !== false && l.name !== KEEP);
  for (const l of go) for (const [model, field] of POINTERS) { const n = db.find(model, r => r[field] === l.id).length; assert.equal(n, 0, `"${l.name}" is still used by ${n} ${model} record(s), not hiding it`); }
  const undo = go.map(l => ({ model: 'location', id: l.id, was: { active: l.active ?? null } }));
  for (const l of go) db.update('location', l.id, { active: false });
  db.audit(null, 'update', 'location', null, `Hid locations: ${go.map(l => l.name).join(', ')}`);
  return undo;
}
function putBack(undo) { for (const u of [...undo].reverse()) db.update(u.model, u.id, u.was); db.audit(null, 'update', 'location', null, 'Hidden locations shown again from the undo file'); }

if (undoFile) {
  const undo = JSON.parse(fs.readFileSync(undoFile, 'utf8'));
  await db.withStore(() => { putBack(undo); console.log('locations now:', names()); });
  console.log(`Put back ${undo.length} changes.`); process.exit(0);
}
await db.withStore(() => {}); // read only: pulls the snapshot
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory';
Object.assign(globalThis.__hrms, { last: 0, epoch: 0 }); // keep the copy when the in-memory backend answers its first pull
const before = await db.withStore(() => ({ snap: snapshot(), names: names() }));
const undo = await db.withStore(hide);
const after = await db.withStore(names);
await db.withStore(() => putBack(undo));
assert.equal(await db.withStore(snapshot), before.snap, 'rehearsal: undo did not restore the original data');
assert.deepEqual(after, [KEEP]);
console.log('rehearsal:', before.names, 'becomes', after, '; checked', POINTERS.length, 'fields that point at a location; undo restored the copy exactly');
if (!apply) { console.log('Nothing was changed. Add --apply to run it on the database.'); process.exit(0); }
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
const done = await db.withStore(() => { const u = hide(); fs.writeFileSync(UNDO_FILE, JSON.stringify(u, null, 1)); return u; }); // undo file is on disk before the save is sent
db.resetStore();
console.log('database now:', await db.withStore(names));
console.log(`Applied ${done.length} changes. Undo: node --env-file=.env.local scripts/hide-other-locations.mjs --undo ${UNDO_FILE}`);
