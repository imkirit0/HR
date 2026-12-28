// The browser's offline queue, with a stand-in for the browser.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
let store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const { setQueueUser, capture, flush } = await import('../lib/offline.js');
const punch = at => ({ path: 'x/punch', method: 'POST', body: { at } });
const left = () => JSON.parse(store['hrms:offline'] || '[]').map(i => i.body.at);
const refuse = status => async () => { throw Object.assign(new Error('no'), { status }); };
beforeEach(() => { store = {}; });

test('on a shared PC each person sends only their own offline check-ins', async () => {
  setQueueUser(1); capture(punch('a')); setQueueUser(2); capture(punch('b'));
  const sent = []; const send = async (path, o) => { sent.push([o.user, o.body.at]); };
  assert.equal((await flush(send)).sent, 1); assert.deepEqual(sent, [[2, 'b']]); assert.deepEqual(left(), ['a']);
  setQueueUser(1); await flush(send); assert.deepEqual(sent, [[2, 'b'], [1, 'a']]); assert.deepEqual(left(), []);
});
test('check-ins wait on a conflict or server error and are reported when refused for good', async () => {
  setQueueUser(1); capture(punch('a')); capture(punch('b'));
  for (const s of [undefined, 409, 429, 500]) assert.equal((await flush(refuse(s))).kept, 2);
  assert.deepEqual(left(), ['a', 'b']);
  assert.deepEqual((await flush(refuse(400))).refused.map(r => r.at), ['a', 'b']); assert.deepEqual(left(), []);
});
test('something captured while sending is not lost', async () => {
  setQueueUser(1); capture(punch('a')); await flush(async () => capture(punch('b'))); assert.deepEqual(left(), ['b']);
});
