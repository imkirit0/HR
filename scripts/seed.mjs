// Seeds Supabase and creates the Supabase Auth accounts.
//   npm run seed                                  demo data (only if the database is empty)
//   npm run seed -- --config --admin you@org.com  real installation: configuration and one Super Admin, no demo people
//   npm run seed -- --reset                       wipes all records first; refused unless the database is on this machine
import * as db from '../lib/server/db.js';
import { seedAll, seedConfig } from '../lib/server/seed.js';

const stop = msg => { console.error(msg); process.exit(1); };
const argv = process.argv.slice(2);
const reset = argv.includes('--reset'), config = argv.includes('--config');
const login = config && argv.includes('--admin') ? argv[argv.indexOf('--admin') + 1] : null;
if (config && !/^\S+@\S+\.\S+$/.test(login || '')) stop('Give the first Super Admin: npm run seed -- --config --admin you@example.com');
const password = process.env.SEED_PASSWORD || (config ? null : 'Gtec@2026');
if (config && (password || '').length < 8) stop('Set SEED_PASSWORD (at least 8 characters): it becomes the Super Admin\'s first password.');
const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname;
if (reset && !['localhost', '127.0.0.1', '[::1]'].includes(host) && process.env.SEED_ALLOW_RESET !== '1') stop(`Refused: --reset deletes every record on ${host}. If you are sure, set SEED_ALLOW_RESET=1 for this one command.`);

if (reset) await db.wipe();
const empty = await db.withStore(() => db.isEmpty());
if (!empty) stop('Database already has data. Nothing was changed.');
const users = await db.withStore(async () => {
  await db.reserve(12000);
  if (!config) return seedAll();
  seedConfig();
  return [db.insert('user', { name: 'Super Admin', login, roles: ['su'], employee: null, prefs: {}, active: true, created_at: db.now() })];
});
const auth = db.admin().auth.admin;
const existing = new Map(); for (let page = 1; ; page++) { const { data, error } = await auth.listUsers({ page, perPage: 200 }); if (error) throw error; data.users.forEach(u => existing.set(u.email, u.id)); if (data.users.length < 200) break; }
const ids = {};
for (const u of users) {
  let id = existing.get(u.login.toLowerCase());
  if (id) { const { error } = await auth.updateUserById(id, { password }); if (error) throw error; } else { const { data, error } = await auth.createUser({ email: u.login, password, email_confirm: true }); if (error) throw error; id = data.user.id; }
  ids[u.id] = id;
}
await db.withStore(() => { for (const [uid, auth_id] of Object.entries(ids)) db.update('user', Number(uid), { auth_id }); });
if (config) console.log(`Configuration created. Sign in as ${login} with SEED_PASSWORD, then review Settings before importing employees.`);
else {
  console.log(`Seeded ${users.length} users. Password for every demo account: ${password}`);
  for (const u of users) console.log(`  ${u.login.padEnd(30)} ${u.name} [${u.roles.join(', ') || 'employee'}]`);
}
