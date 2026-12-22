// Framework-free API: (ctx, method, path, query, body) → JSON. The Next.js route handler wraps this with
// Supabase auth and the store's unit of work; tests call it directly.
import { M, ROLES, publicMeta } from './models.js';
import * as db from './db.js';
import * as E from './engine.js';
import { rpc as hrRpc, need } from './hr.js';
import { rpc as payRpc } from './payroll.js';
import { rpc as opsRpc } from './ops.js';
import { rpc as platRpc, wire } from './platform.js';

export const rpc = { ...hrRpc, ...payRpc, ...opsRpc, ...platRpc };
wire({ myNotices: opsRpc.myNotices });
const { fail } = E;

E.hooks.user = {
  beforeSave(rec, old, ctx) {
    if (!old && !ctx.system && !ctx.viaAdmin) fail('Create users from Settings, Users');
    const grants = (rec.roles || []).filter(r => !(old?.roles || []).includes(r));
    if (grants.includes('su') && !ctx.su && !ctx.system) fail('Only a Super Admin can grant the Super Admin role', 403);
    if ((rec.roles || []).some(r => !ROLES[r])) fail('Unknown role');
    if (old && rec.login !== old.login && !ctx.system) fail('The sign-in email cannot be changed here');
  },
};
/** Create or update a user together with their Supabase Auth account. */
rpc.userSave = async (ctx, { id, name, login, password, roles = [], employee, location, active = true }) => {
  need(ctx, 'sa');
  const sys = { ...ctx, viaAdmin: true };
  if (id) {
    const u = db.get('user', id) || fail('User not found', 404);
    if (password && password.length < 8) fail('Use at least 8 characters');
    E.write(sys, 'user', id, { name, roles, employee, location }); db.update('user', id, { active: !!active });
    if (password && u.auth_id) { const { error } = await db.admin().auth.admin.updateUserById(u.auth_id, { password }); if (error) fail(error.message); } // last: it cannot be rolled back
    return { id };
  }
  if (!/^\S+@\S+\.\S+$/.test(login || '')) fail('Enter a valid email address');
  if ((password || '').length < 8) fail('Use at least 8 characters for the password');
  if (db.one('user', u => u.login?.toLowerCase() === login.toLowerCase())) fail('A user with this email already exists');
  let auth_id = null;
  if (process.env.HRMS_BACKEND !== 'memory') { const { data, error } = await db.admin().auth.admin.createUser({ email: login, password, email_confirm: true }); if (error) fail(error.message); auth_id = data.user.id;
    db.onFail(async () => { const { error: e } = await db.admin().auth.admin.deleteUser(auth_id); if (e) throw e; }); }
  const u = E.create(sys, 'user', { name, login, roles, employee, location }); db.update('user', u.id, { auth_id });
  return { id: u.id };
};
rpc.audit = async (ctx, q) => { need(ctx, 'sa', 'hh'); return db.auditLog(q || {}); };
rpc.recordAudit = async (ctx, { model, record }) => { E.read(ctx, model, record); need(ctx, 'sa', 'hh', 'ho', 'pf'); return db.auditLog({ model, record: Number(record), limit: 100 }); };

const parse = v => { try { return v ? JSON.parse(v) : undefined; } catch { fail('Bad filter'); } };
export async function handle(ctx, method, path, query = {}, body = {}) {
  const [a, b, c, d, e] = path;
  if (a === 'me') {
    const u = ctx.user; const emp = db.get('employee', ctx.emp);
    return { user: { id: u.id, name: u.name, login: u.login, roles: [...ctx.roles], employee: ctx.emp, location: u.location || emp?.location, location_name: E.display('location', u.location || emp?.location), prefs: u.prefs || {}, team: ctx.team.size, initials: u.name.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase() },
      meta: publicMeta(), can: Object.fromEntries(Object.keys(M).map(m => [m, E.canCreate(ctx, m)])), today: db.today() };
  }
  if (a === 'r') {
    if (!M[b] || M[b].access === '') fail('Unknown record type', 404);
    if (!c) return method === 'GET' ? E.list(ctx, b, { domain: parse(query.domain), q: query.q, order: query.order, limit: query.limit || 500, offset: Number(query.offset) || 0, archived: query.archived === '1' }) : E.read(ctx, b, E.create(ctx, b, body).id);
    if (!d) {
      if (method === 'GET') return E.read(ctx, b, c);
      if (method === 'PATCH') { E.write(ctx, b, c, body); return E.read(ctx, b, c); }
      if (method === 'DELETE') { E.archive(ctx, b, c, false); return { ok: true }; }
    }
    if (d === 'restore') { E.archive(ctx, b, c, true); return { ok: true }; }
    if (d === 'do') { E.act(ctx, b, c, e, body); return E.read(ctx, b, c); }
  }
  if (a === 'bulk') { // FR-26.3
    const { model, ids = [], op, values } = body; let n = 0; if (!M[model]) fail('Unknown record type', 404);
    await db.reserve(100 + 8 * ids.length);
    for (const id of ids) { if (op === 'archive') E.archive(ctx, model, id, false); else if (op === 'write') E.write(ctx, model, id, values); else if (op === 'act') E.act(ctx, model, id, values.action, values); else fail('Unknown bulk action'); n++; }
    return { done: n };
  }
  if (a === 'thread') {
    if (method === 'GET') return E.thread(ctx, b, c);
    E.read(ctx, b, c); if (!String(body.body || '').trim() && !body.files?.length) fail('Write a message first');
    if (!['message', 'note'].includes(body.kind)) fail('Unknown message type');
    E.post(ctx, b, c, body.kind, String(body.body || '').slice(0, 5000), body.files); return E.thread(ctx, b, c);
  }
  if (a === 'approvals') {
    if (b === 'inbox') return E.inbox(ctx);
    if (b === 'mine') return E.inbox(ctx, true);
    if (b === 'decide') { const ids = body.ids || [body.id]; await db.reserve(100 + 8 * ids.length); for (const id of ids) E.decide(ctx, id, body.decision, body.remarks || ''); return { done: ids.length }; }
    if (b === 'for') { const ap = db.find('approval', x => x.model === c && x.record === Number(d)).at(-1); if (!ap) return null; E.read(ctx, c, d); return { ...ap, mine: E.myStep(ctx, ap) >= 0, can_override: ctx.su && ap.state === 'pending' }; }
  }
  if (b === 'importCommit') await db.reserve(100 + 6 * (body.rows?.length || 0));
  if (b === 'yearEnd') await db.reserve(100 + 4 * db.all('employee').length * db.all('leave_type').length);
  if (a === 'x' && Object.hasOwn(rpc, b)) return (await rpc[b](ctx, method === 'GET' ? query : body)) ?? null;
  fail('Not found', 404);
}
