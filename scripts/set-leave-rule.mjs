// One-off (30 Dec 2026): Casual Leave earns 2 days a month and carries forward without limit, as decided by the owner.
//   node --env-file=.env.local scripts/set-leave-rule.mjs            rehearse on an in-memory copy, change nothing
//   node --env-file=.env.local scripts/set-leave-rule.mjs --apply    rehearse, then apply and write the undo file
//   node --env-file=.env.local scripts/set-leave-rule.mjs --undo     put the earlier values back
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as db from '../lib/server/db.js';
import { accrue, balance, activeEmps } from '../lib/server/hr.js';

const UNDO_FILE = 'supabase/rollbacks/20261230_leave_rule.undo.json';
const RULE = { accrual_per_month: 2, carry_forward_max: 9999, unit: 'half' }; // 9999: no practical limit at year end
const type = () => { const t = db.find('leave_type', x => x.active !== false && x.code === 'CL'); assert.equal(t.length, 1, 'expected one active Casual Leave type'); return t[0]; };
const build = () => { const t = type(); const was = Object.fromEntries(Object.keys(RULE).map(k => [k, k in t ? t[k] : '(absent)'])); db.update('leave_type', t.id, RULE); db.audit(null, 'update', 'leave_type', t.id, 'Casual Leave: 2 days a month, carried forward without limit'); return { id: t.id, was }; };
const putBack = u => { db.update('leave_type', u.id, Object.fromEntries(Object.entries(u.was).map(([k, v]) => [k, v === '(absent)' ? undefined : v]))); db.audit(null, 'update', 'leave_type', u.id, 'Casual Leave rule put back from the undo file'); };
const argv = process.argv.slice(2);

if (argv.includes('--undo')) { await db.withStore(() => putBack(JSON.parse(fs.readFileSync(UNDO_FILE, 'utf8')))); console.log('Put back.'); process.exit(0); }
await db.withStore(() => {});
const live = process.env.HRMS_BACKEND; process.env.HRMS_BACKEND = 'memory'; Object.assign(globalThis.__hrms, { last: 0, epoch: 0 });
const snap = () => JSON.stringify(db.all('leave_type'));
const before = await db.withStore(snap);
const undo = await db.withStore(build);
// what the nightly job will then do, on the copy only: everyone active gets 2 days, once
const seen = await db.withStore(() => { accrue(); accrue(); const t = type(), y = +new Date().getFullYear(); const b = activeEmps().map(e => balance(e.id, t.id, y).remaining); return { staff: b.length, balances: [...new Set(b)], credits: db.find('leave_alloc', a => a.type === t.id).length }; });
assert.ok(seen.balances.includes(2) && seen.balances.every(n => n > 0 && n <= 2), 'rehearsal: 2 days each, less only for this month\'s joiners'); assert.equal(seen.credits, seen.staff, 'rehearsal: one credit each, even when the job runs twice');
await db.withStore(() => putBack(undo)); assert.equal(await db.withStore(snap), before, 'rehearsal: undo did not restore the leave types');
console.log('rehearsal ok:', seen, '| was:', undo.was, '| undo restored the copy exactly');
if (!argv.includes('--apply')) { console.log('Nothing was changed.'); process.exit(0); }
if (live === undefined) delete process.env.HRMS_BACKEND; else process.env.HRMS_BACKEND = live;
db.resetStore();
await db.withStore(() => { const u = build(); fs.writeFileSync(UNDO_FILE, JSON.stringify(u, null, 1)); });
console.log(`Applied. Undo: node --env-file=.env.local scripts/set-leave-rule.mjs --undo`);
