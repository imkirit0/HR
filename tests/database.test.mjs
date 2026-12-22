// The store against a real Supabase: everything else runs in memory, where loading and saving do nothing.
// Needs a local stack with the migrations applied (npx supabase start), then:
//   HRMS_TEST_SUPABASE_URL=http://127.0.0.1:54321 HRMS_TEST_SUPABASE_SECRET_KEY=... npm test
// It adds a few records of its own type and removes them again. It never wipes, and refuses a database that is not on this machine.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
const url = process.env.HRMS_TEST_SUPABASE_URL, key = process.env.HRMS_TEST_SUPABASE_SECRET_KEY;
const skip = !(url && key) && 'set HRMS_TEST_SUPABASE_URL and HRMS_TEST_SUPABASE_SECRET_KEY to run it';
if (!skip && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('The database test runs only against a local Supabase');
if (!skip) { delete process.env.HRMS_BACKEND; process.env.NEXT_PUBLIC_SUPABASE_URL = url; process.env.SUPABASE_SECRET_KEY = key; }
const db = await import('../lib/server/db.js');
const T = `dbtest_${Date.now()}`; const S = fn => db.withStore(fn);
after(async () => { if (skip) return; db.resetStore(); await S(() => { for (const r of db.all(T)) db.remove(T, r.id); }); });

test('records survive a restart in the order they were created', { skip }, async () => {
  const ids = await S(() => ['a', 'b', 'c'].map(name => db.insert(T, { name }).id));
  await S(() => db.update(T, ids[0], { name: 'a2' })); // now the last one changed
  await S(() => db.remove(T, ids[1]));
  db.resetStore();
  await S(() => { assert.deepEqual(db.all(T).map(r => [r.id, r.name]), [[ids[0], 'a2'], [ids[2], 'c']]); });
});
test('a change made by another server first is a clean 409, and nothing of the request is saved', { skip }, async () => {
  const [mine, other] = await S(() => [db.insert(T, { v: 1 }), db.insert(T, { v: 1 })]);
  const seqOf = async id => (await db.admin().from('records').select('seq').eq('id', id).single()).data.seq;
  await assert.rejects(S(async () => {
    const { error } = await db.admin().rpc('hrms_push', { writes: [{ op: 'u', id: mine.id, model: T, data: { v: 2 }, seq: await seqOf(mine.id) }], audits: [] }); assert.equal(error, null);
    db.update(T, other.id, { v: 3 }); db.update(T, mine.id, { v: 3 });
  }), { status: 409 });
  await S(() => { assert.deepEqual([db.get(T, mine.id).v, db.get(T, other.id).v], [2, 1]); });
});
