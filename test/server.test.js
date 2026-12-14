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
  for (let i = 0; i < 40; i++) b.send(JSON.stringify({ t: 'relay', d: { ping: i } }));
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
  await q.end();
  s.stop();
  await db.close();
});
