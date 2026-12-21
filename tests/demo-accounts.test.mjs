// The login page's demo list must match the roles the seed gives each account.
process.env.HRMS_BACKEND = 'memory';
import test from 'node:test';
import assert from 'node:assert/strict';
const db = await import('../lib/server/db.js');
const { ROLES } = await import('../lib/server/models.js');
const { seedAll } = await import('../lib/server/seed.js');
const { DEMO } = await import('../lib/demo-accounts.js');

test('login page demo accounts match the seeded roles', async () => {
  await db.reserve(12000);
  await db.withStore(() => {
    seedAll();
    for (const [login, , label, roles] of DEMO) {
      const u = db.one('user', x => x.login === `${login}@gteceducation.com`);
      assert.ok(u, `${login} is not seeded`);
      assert.deepEqual([...u.roles].sort(), [...roles].sort(), `${login}: login page says ${roles}, seed says ${u.roles}`);
      for (const r of roles.length ? roles : ['em']) assert.ok(label.includes(ROLES[r]), `${login}: label "${label}" does not name role ${ROLES[r]}`);
    }
  });
});
