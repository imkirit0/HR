// Sets department heads and, where a chain is given, the reporting line inside the department.
//   "Department=headId"            head only: just the department record changes
//   "Department=topId>nextId"      chain: top is the head, each next person reports to the one before, everyone else in the department reports to the last
//   node --env-file=.env.local scripts/set-department-heads.mjs "Global Campus=62084" "Technical Support=62016>62154"            rehearse on an in-memory copy, change nothing
//   node --env-file=.env.local scripts/set-department-heads.mjs "Global Campus=62084" "Technical Support=62016>62154" --apply    rehearse, then apply and write an undo file
//   node --env-file=.env.local scripts/set-department-heads.mjs --undo <file>                                                     put back what the undo file recorded
// Ids are employee record ids.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';

const argv = process.argv.slice(2), apply = argv.includes('--apply'), undoFile = argv.includes('--undo') ? argv[argv.indexOf('--undo') + 1] : null;
const pairs = argv.filter(a => a.includes('=')).map(a => { const i = a.lastIndexOf('='); return [a.slice(0, i), a.slice(i + 1).split('>').map(Number)]; });
const nm = id => (id ? db.get('employee', id)?.name : null) ?? 'none';
const state = () => ({ heads: Object.fromEntries(db.find('department', d => d.active !== false).map(d => [d.name, nm(d.manager)])), reports: Object.fromEntries(db.find('employee', e => e.manager).map(e => [e.name, nm(e.manager)])) });
const snapshot = () => JSON.stringify([db.all('department'), db.all('employee').map(e => [e.id, e.manager])]);
const here = e => e && e.active !== false && !['separated', 'withdrawn'].includes(e.state);

function setHeads() {
  const undo = [], set = (model, id, manager) => { const old = db.get(model, id); if ((old.manager ?? null) === manager) return; undo.push({ model, id, was: 'manager' in old ? old.manager : '(absent)' }); db.update(model, id, { manager }); };
  const todo = pairs.map(([name, chain]) => {
    const d = db.find('department', x => x.active !== false && x.name === name); assert.equal(d.length, 1, `expected one active department named "${name}"`);
    for (const id of chain) assert.ok(here(db.get('employee', id)), `employee ${id} for "${name}" not found or no longer active`);
    assert.equal(new Set(chain).size, chain.length, `"${name}": the same person appears twice in the chain`);
    return [d[0], chain];
  }); // everything is checked before anything changes
  for (const [d, chain] of todo) {
    set('department', d.id, chain[0]);
    if (chain.length < 2) continue;
    chain.slice(1).forEach((id, i) => set('employee', id, chain[i]));
    for (const e of db.find('employee', x => x.department === d.id && here(x) && !chain.includes(x.id))) set('employee', e.id, chain.at(-1));
  }
  db.audit(null, 'update', 'department', null, `Department heads set: ${todo.map(([d, c]) => `${d.name}: ${c.map(nm).join(' > ')}${c.length > 1 ? ' > team' : ''}`).join('; ')}`);
  return undo;
}
// '(absent)' puts the record back without the field at all, so the undo is exact
function putBack(undo) { for (const u of [...undo].reverse()) db.update(u.model, u.id, { manager: u.was === '(absent)' ? undefined : u.was }); db.audit(null, 'update', 'department', null, 'Department heads and reporting lines put back from an undo file'); }

if (undoFile) {
  const undo = JSON.parse(fs.readFileSync(undoFile, 'utf8'));
  await db.withStore(() => { putBack(undo); console.log('now:', state()); });
  console.log(`Put back ${undo.length} changes.`); process.exit(0);
}
assert.ok(pairs.length, 'give at least one "Department name=employee id" pair');
await db.withStore(() => {}); // read only: pulls the snapshot
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory';
Object.assign(globalThis.__hrms, { last: 0, epoch: 0 }); // keep the copy when the in-memory backend answers its first pull
const before = await db.withStore(() => ({ snap: snapshot(), ...state() }));
const undo = await db.withStore(setHeads);
const after = await db.withStore(state);
await db.withStore(() => putBack(undo));
assert.equal(await db.withStore(snapshot), before.snap, 'rehearsal: undo did not restore the original data');
const diff = (a, b) => Object.fromEntries(Object.entries(a).filter(([k, v]) => v !== b[k]).map(([k, v]) => [k, `${b[k] ?? 'none'} to ${v}`]));
const tally = r => Object.entries(r).reduce((t, [, m]) => ((t[m] = (t[m] || 0) + 1), t), {});
console.log('rehearsal:', undo.length, 'changes. heads:', diff(after.heads, before.heads), '| people now reporting to each manager:', tally(after.reports), '; undo restored the copy exactly');
if (!apply) { console.log('Nothing was changed. Add --apply to run it on the database.'); process.exit(0); }
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
const file = `supabase/rollbacks/${db.now().replace(/\D/g, '').slice(0, 14)}_department_heads.undo.json`;
await db.withStore(() => { const u = setHeads(); fs.writeFileSync(file, JSON.stringify(u, null, 1)); return u; }); // undo file is on disk before the save is sent
db.resetStore();
const end = await db.withStore(state);
console.log('database now: heads', end.heads, '| reporting', tally(end.reports));
console.log(`Applied. Undo: node --env-file=.env.local scripts/set-department-heads.mjs --undo ${file}`);
