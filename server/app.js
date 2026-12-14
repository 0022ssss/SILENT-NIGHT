// HTTP: the game page, health check and the player API.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { attachRooms } = require('./rooms');
const { limiter } = require('./limit');
const { cleanName } = require('./names');

// Render puts the visitor's address first in x-forwarded-for.
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
// Browsers send Origin; it must be this site. (Scripts can fake it, so it is not authentication.)
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

const ROLES = { santa: 30000, dad: 8000 }; // shortest time that can be real, in ms

function createServer({ db, secret = crypto.randomBytes(32), htmlPath = path.join(__dirname, '..', 'public', 'index.html') }) {
  // A run ticket records when a game started, so a time longer than the real one cannot be shortened after the fact.
  const sign = text => crypto.createHmac('sha256', secret).update(text).digest('base64url');
  const ticket = role => {
    const body = [crypto.randomUUID(), role, Date.now()].join('.');
    return body + '.' + sign(body);
  };
  const openTicket = value => {
    const parts = String(value).split('.');
    if (parts.length !== 4) return null;
    const a = Buffer.from(sign(parts.slice(0, 3).join('.'))), b = Buffer.from(parts[3]);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return { run: parts[0], role: parts[1], start: Number(parts[2]) };
  };
  const html = fs.readFileSync(htmlPath);
  const gz = zlib.gzipSync(html);
  const etag = '"' + crypto.createHash('sha256').update(html).digest('hex').slice(0, 24) + '"';
  const perIp = limiter(20, 60_000);      // player API calls per visitor per minute
  const creations = limiter(300, 3_600_000); // new players per hour, all visitors together

  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const readJson = req => new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 2048) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks))); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });

  async function player(req, res) {
    if (!sameOrigin(req)) return json(res, 403, { error: 'forbidden' });
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'json only' });
    if (!perIp(clientIp(req))) return json(res, 429, { error: 'too many requests' });
    let body;
    try { body = await readJson(req); } catch { return json(res, 400, { error: 'bad request' }); }
    const name = cleanName(body?.name);
    if (!name) return json(res, 400, { error: 'name required' });
    if (!db) return json(res, 503, { error: 'database not configured' });
    try {
      if (body.id !== undefined) {
        const updated = await db.renamePlayer(String(body.id), body.token, name);
        return updated ? json(res, 200, updated) : json(res, 404, { error: 'unknown player' });
      }
      if (!creations('all')) return json(res, 429, { error: 'too many requests' });
      return json(res, 201, await db.createPlayer(name));
    } catch (err) {
      console.error('player api:', err.message);
      return json(res, 503, { error: 'database unavailable' });
    }
  }

  // shared checks for the ranking calls; returns the parsed body or answers the request itself
  async function accept(req, res) {
    if (!sameOrigin(req)) return json(res, 403, { error: 'forbidden' });
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'json only' });
    if (!perIp(clientIp(req))) return json(res, 429, { error: 'too many requests' });
    try { return (await readJson(req)) || {}; } catch { return json(res, 400, { error: 'bad request' }); }
  }
  async function run(req, res) {
    const body = await accept(req, res);
    if (!body) return;
    if (!Object.hasOwn(ROLES, body.role)) return json(res, 400, { error: 'unknown role' });
    json(res, 200, { run: ticket(body.role) });
  }
  async function score(req, res) {
    const body = await accept(req, res);
    if (!body) return;
    const t = openTicket(body.run);
    const ms = Math.round(Number(body.ms));
    // 2 s of slack for clock differences
    if (!t || !Object.hasOwn(ROLES, t.role) || !(ms >= ROLES[t.role] && ms <= 3600000) || Date.now() - t.start < ms - 2000)
      return json(res, 400, { error: 'score rejected' });
    if (!db) return json(res, 503, { error: 'database not configured' });
    try {
      if (!(await db.addScore(String(body.id), body.token, t.run, t.role, ms))) return json(res, 404, { error: 'unknown player' });
      return json(res, 201, { top: await db.topScores(t.role) });
    } catch (err) {
      console.error('score api:', err.message);
      return json(res, 503, { error: 'database unavailable' });
    }
  }
  async function scores(req, res) {
    const role = new URL(req.url, 'http://x').searchParams.get('role');
    if (!Object.hasOwn(ROLES, role)) return json(res, 400, { error: 'unknown role' });
    if (!db) return json(res, 503, { error: 'database not configured' });
    try { return json(res, 200, { top: await db.topScores(role) }); }
    catch (err) { console.error('scores api:', err.message); return json(res, 503, { error: 'database unavailable' }); }
  }

  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    // Render's health check: must not depend on the database, so Neon can sleep.
    if (url === '/health') return res.end('ok');
    if (url === '/api/player' && req.method === 'POST') return player(req, res);
    if (url === '/api/run' && req.method === 'POST') return run(req, res);
    if (url === '/api/score' && req.method === 'POST') return score(req, res);
    if (url === '/api/scores' && req.method === 'GET') return scores(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (url !== '/' && url !== '/index.html') { res.writeHead(404); return res.end('not found'); }
    // the page is large: browsers keep it and only download again when it changed
    const headers = { 'Cache-Control': 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match']?.includes(etag)) { res.writeHead(304, headers); return res.end(); }
    const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8', ...(zip && { 'Content-Encoding': 'gzip' }) });
    res.end(zip ? gz : html);
  });
  const wss = attachRooms(server, { sameOrigin, clientIp });
  return { server, wss };
}
module.exports = { createServer };
