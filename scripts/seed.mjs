// Seeds demo data into Supabase and creates one Supabase Auth account per demo user.
//   npm run seed            (only if the database is empty)
//   npm run seed -- --reset (wipes records first)
import * as db from '../lib/server/db.js';
import { seedAll } from '../lib/server/seed.js';

const reset = process.argv.includes('--reset');
const password = process.env.SEED_PASSWORD || 'Gtec@2026';
if (reset) await db.wipe();
const empty = await db.withStore(() => db.isEmpty());
if (!empty) { console.log('Database already has data. Use "npm run seed -- --reset" to replace it.'); process.exit(0); }
await db.reserve(12000);
const users = await db.withStore(() => seedAll());
const auth = db.admin().auth.admin;
const existing = new Map(); for (let page = 1; ; page++) { const { data, error } = await auth.listUsers({ page, perPage: 200 }); if (error) throw error; data.users.forEach(u => existing.set(u.email, u.id)); if (data.users.length < 200) break; }
const ids = {};
for (const u of users) {
  let id = existing.get(u.login);
  if (id) await auth.updateUserById(id, { password }); else { const { data, error } = await auth.createUser({ email: u.login, password, email_confirm: true }); if (error) throw error; id = data.user.id; }
  ids[u.id] = id;
}
await db.withStore(() => { for (const [uid, auth_id] of Object.entries(ids)) db.update('user', Number(uid), { auth_id }); });
console.log(`Seeded ${users.length} users. Password for every demo account: ${password}`);
for (const u of users) console.log(`  ${u.login.padEnd(30)} ${u.name} [${u.roles.join(', ') || 'employee'}]`);
