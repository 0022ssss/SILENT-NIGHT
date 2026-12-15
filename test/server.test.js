// node --test. Database tests run only when TEST_DATABASE_URL points to an empty database.
const test = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');
const { createServer } = require('../server/app');
const { createDb } = require('../server/db');

async function start(db) {
  const app = createServer({ db });
  await new Promise(r => app.server.listen(0, r));
  const base = 'http://127.0.0.1:' + app.server.address().port;
  const stop = () => { for (const ws of app.wss.clients) ws.terminate(); app.server.closeAllConnections(); app.server.close(); };
  return { base, stop };
}
const post = (base, body, headers = {}) =>
  fetch(base + '/api/player', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('page, health check and caching work without a database', async () => {
  const s = await start(null);
  assert.equal(await (await fetch(s.base + '/health')).text(), 'ok');
  const page = await fetch(s.base + '/');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /SILENT NIGHT/);
  assert.equal((await fetch(s.base + '/', { headers: { 'If-None-Match': page.headers.get('etag') } })).status, 304);
  for (const p of ['/server/db.js', '/.env', '/package.json', '/../package.json']) assert.equal((await fetch(s.base + p)).status, 404);
  assert.equal((await post(s.base, { name: 'a' })).status, 503);
  s.stop();
});

test('player API rejects bad input and other sites', async () => {
  const s = await start(null);
  assert.equal((await post(s.base, { name: 'a' }, { Origin: 'https://example.com' })).status, 403);
  assert.equal((await post(s.base, 'not json')).status, 400);
  assert.equal((await post(s.base, { name: '  ' })).status, 400);
  assert.equal((await post(s.base, { name: 'x' }, { 'Content-Type': 'text/plain' })).status, 415);
  let last;
  for (let i = 0; i < 25; i++) last = await post(s.base, { name: '' });
  assert.equal(last.status, 429);
  s.stop();
});

test('lobby: roles come from the server and only lobby messages are forwarded', async () => {
  const s = await start(null);
  const url = s.base.replace('http', 'ws') + '/ws';
  const open = () => new Promise(r => {
    const ws = new WebSocket(url);
    ws.inbox = [];
    ws.on('message', d => ws.inbox.push(JSON.parse(d)));
    ws.on('open', () => r(ws));
  });
  const wait = () => new Promise(r => setTimeout(r, 150));
  const a = await open(), b = await open(), c = await open();
  a.send(JSON.stringify({ t: 'create' })); await wait();
  const { code, role } = a.inbox[0];
  assert.equal(role, 'santa');
  b.send(JSON.stringify({ t: 'join', code })); await wait();
  assert.equal(b.inbox[0].role, 'dad');
  c.send(JSON.stringify({ t: 'join', code })); await wait();
  assert.equal(c.inbox[0].t, 'error');
  a.inbox.length = b.inbox.length = 0;
  a.send(JSON.stringify({ t: 'relay', d: { win: true, time: 1 } }));
  a.send(JSON.stringify({ t: 'relay', d: { name: 'abcdefghijklmnop', extra: 1 } }));
  await wait();
  assert.deepEqual(b.inbox, [{ t: 'relay', d: { name: 'abcdefghijkl' } }]);
  const closed = new Promise(r => b.on('close', r));
  for (let i = 0; i < 90; i++) b.send(JSON.stringify({ t: 'relay', d: { ping: i } }));
  assert.equal(await closed, 1008);
  await wait();
  assert.ok(a.inbox.some(m => m.t === 'left'));
  const foreign = new WebSocket(url, { origin: 'https://example.com' });
  await new Promise(r => { foreign.on('error', r); foreign.on('open', () => assert.fail('other origin accepted')); });
  s.stop();
});

test('player data is saved in PostgreSQL', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = createDb(process.env.TEST_DATABASE_URL);
  await Promise.all([db.init(), createDb(process.env.TEST_DATABASE_URL).init()]); // two servers starting together
  const s = await start(db);
  const made = await (await post(s.base, { name: "Red'); DROP TABLE players;--" })).json();
  assert.ok(made.id && made.token);
  assert.equal(made.name, "Red'); DROP ");
  assert.equal((await post(s.base, { id: made.id, token: made.token, name: 'そうた' })).status, 200);
  assert.equal((await post(s.base, { id: made.id, token: 'wrong', name: 'thief' })).status, 404);
  assert.equal((await post(s.base, { id: 'not-a-uuid', token: made.token, name: 'x' })).status, 404);
  const { Client } = require('pg');
  const q = new Client({ connectionString: process.env.TEST_DATABASE_URL });
  await q.connect();
  const rows = (await q.query('SELECT name, token_hash FROM players WHERE id = $1', [made.id])).rows;
  assert.equal(rows[0].name, 'そうた');
  assert.notEqual(rows[0].token_hash, made.token);
  // ranking: a fresh ticket cannot carry a time longer than it has existed
  const send = (url, body) => fetch(s.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const { run } = await (await send('/api/run', { role: 'dad' })).json();
  assert.equal((await send('/api/score', { id: made.id, token: made.token, run, ms: 60000 })).status, 400);
  assert.equal((await send('/api/score', { id: made.id, token: made.token, run: run + 'x', ms: 8000 })).status, 400);
  await new Promise(r => setTimeout(r, 6500));
  assert.equal((await send('/api/score', { id: made.id, token: 'wrong', run, ms: 8100 })).status, 404);
  const saved = await (await send('/api/score', { id: made.id, token: made.token, run, ms: 8100 })).json();
  assert.ok(saved.top.some(o => o.name === 'そうた' && o.ms === 8100));
  const other = (await (await fetch(s.base + '/api/scores?role=santa')).json()).top;
  assert.ok(!other.some(o => o.ms === 8100), 'the two sides have separate tables');
  await q.query('DELETE FROM players WHERE id = $1', [made.id]);
  await q.end();
  s.stop();
  await db.close();
});

test('match: starts when both are ready, and each role sends only its own messages', async () => {
  const s = await start(null);
  const url = s.base.replace('http', 'ws') + '/ws';
  const open = () => new Promise(r => {
    const ws = new WebSocket(url);
    ws.inbox = [];
    ws.on('message', d => ws.inbox.push(JSON.parse(d)));
    ws.on('open', () => r(ws));
  });
  const wait = () => new Promise(r => setTimeout(r, 150));
  const say = (ws, o) => ws.send(JSON.stringify(o));
  const a = await open(), b = await open();
  say(a, { t: 'create' }); await wait();
  say(b, { t: 'join', code: a.inbox[0].code }); await wait();
  say(a, { t: 'game', d: { k: 's', p: [0, 0, 0] } }); await wait();
  assert.ok(!b.inbox.some(m => m.t === 'game'), 'nothing is relayed before the start');
  say(a, { t: 'relay', d: { ready: true } }); say(b, { t: 'relay', d: { ready: true } }); await wait();
  assert.ok(a.inbox.some(m => m.t === 'start') && b.inbox.some(m => m.t === 'start'));
  a.inbox.length = b.inbox.length = 0;
  say(b, { t: 'game', d: { k: 'end', r: 'caught' } });
  say(b, { t: 'game', d: { k: 'ev', e: 'shot', n: 99 } });
  say(b, { t: 'game', d: { k: 'ev', e: 'hurt', n: 20 } });
  say(b, { t: 'game', d: { k: 'ev', e: 'dtrap', id: 1, type: 'caltrop', p: [0, 0, 0] } });
  say(b, { t: 'game', d: { k: 'ev', e: 'dgone', id: 1, type: 'caltrop', p: [0, 0, 0] } });
  say(a, { t: 'game', d: { k: 'ev', e: 'hurt', n: 20 } });
  say(a, { t: 'game', d: { k: 'ev', e: 'dtrap', id: 2, type: 'snare', p: [0, 0, 0] } });
  say(a, { t: 'game', d: { k: 'ev', e: 'dgone', id: 1, type: 'caltrop', p: [0, 0, 0] } });
  await wait();
  assert.deepEqual(a.inbox.map(m => m.d.e), ['hurt', 'dtrap']);
  assert.deepEqual(b.inbox.map(m => m.d.e), ['dgone']);
  s.stop();
});

test('lobby: players can choose or swap roles before match start', async () => {
  const s = await start(null);
  const url = s.base.replace('http', 'ws') + '/ws';
  const open = () => new Promise(r => {
    const ws = new WebSocket(url);
    ws.inbox = [];
    ws.on('message', d => ws.inbox.push(JSON.parse(d)));
    ws.on('open', () => r(ws));
  });
  const wait = () => new Promise(r => setTimeout(r, 150));
  const say = (ws, o) => ws.send(JSON.stringify(o));
  const a = await open(), b = await open();
  say(a, { t: 'create' }); await wait();
  const code = a.inbox[0].code;
  // Host switches to dad before guest joins -> guest gets santa
  say(a, { t: 'role', role: 'dad' }); await wait();
  assert.equal(a.inbox.at(-1).t, 'role');
  assert.equal(a.inbox.at(-1).role, 'dad');
  say(b, { t: 'join', code }); await wait();
  assert.equal(b.inbox[0].role, 'santa');
  // Guest swaps to dad -> host becomes santa
  say(b, { t: 'role', role: 'dad' }); await wait();
  assert.equal(a.inbox.at(-1).role, 'santa');
  assert.equal(b.inbox.at(-1).role, 'dad');
  // Swap again so host=dad, guest=santa, then start and check permissions
  say(a, { t: 'role', role: 'dad' }); await wait();
  say(a, { t: 'relay', d: { ready: true } }); say(b, { t: 'relay', d: { ready: true } }); await wait();
  assert.ok(a.inbox.some(m => m.t === 'start') && b.inbox.some(m => m.t === 'start'));
  a.inbox.length = b.inbox.length = 0;
  // Role change is ignored once match started
  say(a, { t: 'role', role: 'santa' });
  // Host is now dad (may send hurt, not shot); guest is santa (may send shot, not hurt)
  say(a, { t: 'game', d: { k: 'ev', e: 'hurt', n: 15 } });
  say(a, { t: 'game', d: { k: 'ev', e: 'shot', n: 15 } });
  say(b, { t: 'game', d: { k: 'ev', e: 'shot', n: 20 } });
  say(b, { t: 'game', d: { k: 'ev', e: 'hurt', n: 20 } });
  await wait();
  assert.deepEqual(b.inbox.map(m => m.d?.e), ['hurt']);
  assert.deepEqual(a.inbox.map(m => m.d?.e), ['shot']);
  s.stop();
});

