import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './server.js';

async function start(t, opts = {}) {
  const sent = [];
  const app = createApp({ dataDir: mkdtempSync(join(tmpdir(), 'la-')), limits: false, send: async (sub, p) => { sent.push({ to: sub.endpoint, ...JSON.parse(p) }); }, ...opts });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); });
  t.after(() => { srv.closeAllConnections(); srv.close(); app.locals.db.close(); });
  const call = async (path, body, cookie, method = body ? 'POST' : 'GET') => {
    const r = await fetch(`http://localhost:${srv.address().port}/api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] };
  };
  let n = 0;
  const pro = async (over = {}) => {
    const r = await call('/pro/signup', { business: `Biz ${++n}`, phone: `40455500${10 + n}`, pin: '123456', trades: ['drywall'], zip: '30318', radius: 25, ...over });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    const s = await call('/pro/subscribe', { endpoint: `https://web.push.apple.com/p${n}`, keys: { p256dh: 'x', auth: 'y' } }, r.cookie);
    assert.equal(s.status, 200);
    return r.cookie;
  };
  return { call, pro, sent, app };
}
const job = { trade: 'drywall', details: 'Hole in the hallway wall', zip: '30060', name: 'Sam', phone: '(770) 555-0123', consent: true };

test('only businesses in the right trade and area are alerted, without contact details', async t => {
  const { call, pro, sent } = await start(t);
  await pro(); await pro({ trades: ['painting'] }); await pro({ zip: '90210' }); await pro({ radius: 5 });
  assert.equal((await call('/jobs', job)).status, 201);
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(sent.map(s => s.to), ['https://web.push.apple.com/p1']);
  assert.doesNotMatch(JSON.stringify(sent), /5550123|Sam/);
});

test('contact details stay hidden until a business responds, and only three can', async t => {
  const { call, pro } = await start(t);
  const pros = [await pro(), await pro(), await pro(), await pro()];
  const { token } = (await call('/jobs', job)).body;
  const [seen] = (await call('/pro/jobs', null, pros[0])).body;
  assert.equal(seen.phone, undefined); assert.equal(seen.name, undefined);
  const rs = await Promise.all(pros.map(c => call(`/pro/jobs/${seen.id}/respond`, {}, c)));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 200, 200, 409]);
  assert.equal(rs.find(r => r.status === 200).body.phone, '7705550123');
  assert.equal((await call(`/jobs/${token}`)).body.responses.length, 3);
  const loser = pros[rs.findIndex(r => r.status === 409)];
  assert.deepEqual((await call('/pro/jobs', null, loser)).body, []);
});

test('closed and out-of-area jobs cannot be opened by id', async t => {
  const { call, pro } = await start(t);
  const near = await pro(), far = await pro({ zip: '90210' });
  const { token } = (await call('/jobs', job)).body;
  assert.equal((await call('/pro/jobs/1/respond', {}, far)).status, 403);
  await call(`/jobs/${token}/close`, {});
  assert.equal((await call('/pro/jobs/1/respond', {}, near)).status, 409);
  assert.equal((await call('/pro/jobs/1/respond', {})).status, 401);
});

test('bad input is refused', async t => {
  const { call, pro } = await start(t, { inviteCode: 'abc' });
  for (const over of [{ consent: false }, { zip: '00000' }, { phone: '123' }, { trade: 'constructor' }, { details: '' }, { photo: 'aGVsbG8=' }])
    assert.equal((await call('/jobs', { ...job, ...over })).status, 400, JSON.stringify(over));
  assert.equal((await call('/pro/signup', { business: 'x', invite: 'nope' })).status, 403);
  const c = await pro({ invite: 'abc' });
  for (const endpoint of ['http://169.254.169.254/', 'https://evil.com/fcm.googleapis.com', 'https://localhost/'])
    assert.equal((await call('/pro/subscribe', { endpoint, keys: { p256dh: 'x', auth: 'y' } }, c)).status, 400);
});

test('login works and locks after five wrong PINs', async t => {
  const { call, pro } = await start(t);
  await pro();
  assert.equal((await call('/pro/login', { phone: '4045550011', pin: '123456' })).status, 200);
  for (let i = 0; i < 5; i++) assert.equal((await call('/pro/login', { phone: '4045550011', pin: '000000' })).status, 401);
  assert.equal((await call('/pro/login', { phone: '4045550011', pin: '123456' })).status, 429);
});

test('dead subscriptions are removed', async t => {
  const { call, pro, app } = await start(t, { send: async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }); } });
  const c = await pro();
  assert.equal((await call('/pro/test-alert', {}, c)).status, 502);
  assert.equal(app.locals.db.prepare('SELECT COUNT(*) n FROM subs').get().n, 0);
});
