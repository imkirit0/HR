// What was captured without a connection waits in the browser, under the user who captured it: on a shared PC the next person must not send it as their own.
const QKEY = 'hrms:offline';
const queued = () => JSON.parse(localStorage.getItem(QKEY) || '[]');
const save = q => localStorage.setItem(QKEY, JSON.stringify(q));
let user = null, flushing = false;
export const setQueueUser = id => { user = id; };
export const capture = item => save([...queued(), { ...item, user }]);
/** Sends what the signed-in user captured offline. An item leaves the queue only once the server took it or refused it for good; the refusals are returned so the user can be told. */
export async function flush(send) {
  const out = { sent: 0, kept: 0, refused: [] }; if (flushing || user == null || !navigator.onLine) return out;
  flushing = true;
  try {
    for (const it of queued().filter(q => q.user == null || q.user === user)) { // no user: captured before the queue recorded one
      try { await send(it.path, { method: it.method, body: it.body, user }); out.sent++; }
      catch (e) { if (!e.status || e.status === 409 || e.status === 429 || e.status >= 500) { out.kept++; continue; } out.refused.push({ at: it.body?.at, error: e.message }); }
      const q = queued(), i = q.findIndex(z => JSON.stringify(z) === JSON.stringify(it)); if (i >= 0) q.splice(i, 1); save(q); // read again: something may have been captured meanwhile
    }
  } finally { flushing = false; }
  return out;
}
