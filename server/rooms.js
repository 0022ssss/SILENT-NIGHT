// Two-player rooms. The server decides who is in a room and who plays which role,
// and forwards only the message shapes the lobby uses.
const { WebSocketServer } = require('ws');
const { cleanName } = require('./names');

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 200;
const MAX_PER_IP = 8;
const MAX_MESSAGES_PER_SECOND = 60;

// Returns the message to forward, or null when it is not one the lobby sends.
function lobbyData(d) {
  if (!d || typeof d !== 'object') return null;
  if (Number.isFinite(d.ping)) return { ping: d.ping };
  if (Number.isFinite(d.pong)) return { pong: d.pong };
  if (typeof d.ready === 'boolean') return { ready: d.ready };
  if (typeof d.name === 'string') return { name: cleanName(d.name) };
  return null;
}

// In-match messages: each role may send only what it is in charge of.
const EVENTS = {
  santa: ['door', 'power', 'shot', 'stun', 'alarm', 'trap', 'dgone'],
  dad: ['door', 'power', 'hurt', 'closet', 'gone', 'dtrap'],
};
function gameData(d, role) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  if (d.k === 's') return Array.isArray(d.p) && d.p.length <= 4 && d.p.every(Number.isFinite) ? d : null;
  if (d.k === 'w' || d.k === 'end') return role === 'santa' ? d : null;
  if (d.k === 'ev') return EVENTS[role].includes(d.e) ? d : null;
  return null;
}

function attachRooms(server, { sameOrigin, clientIp }) {
  const rooms = new Map(); // code -> { players: [santa, dad], since }
  const perIp = new Map();
  const send = (ws, o) => ws && ws.readyState === 1 && ws.send(JSON.stringify(o));
  const newCode = () => {
    let c;
    do c = Array.from({ length: 4 }, () => ABC[require('crypto').randomInt(ABC.length)]).join('');
    while (rooms.has(c));
    return c;
  };
  function leave(ws) {
    const room = rooms.get(ws.code);
    ws.code = null;
    if (!room) return;
    rooms.delete(room.code);
    for (const other of room.players) if (other !== ws) { other.code = null; send(other, { t: 'left' }); }
  }

  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 4096,
    verifyClient: ({ req }) => sameOrigin(req) && (perIp.get(clientIp(req)) || 0) < MAX_PER_IP,
  });

  wss.on('connection', (ws, req) => {
    const ip = clientIp(req);
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    ws.alive = true;
    let count = 0, windowStart = Date.now();
    ws.on('error', () => {}); // oversize or broken frames just close the socket
    ws.on('pong', () => (ws.alive = true));
    ws.on('message', data => {
      const now = Date.now();
      if (now - windowStart > 1000) { windowStart = now; count = 0; }
      if (++count > MAX_MESSAGES_PER_SECOND) return ws.close(1008, 'too many messages');
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'create') {
        leave(ws);
        if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'error', message: '部屋がいっぱいです。' });
        const code = newCode();
        ws.ready = false;
        ws.role = 'santa';
        rooms.set(code, { code, players: [ws], since: Date.now() });
        ws.code = code;
        send(ws, { t: 'room', code, role: ws.role });
      } else if (m.t === 'join') {
        leave(ws);
        const room = rooms.get(String(m.code));
        if (!room) return send(ws, { t: 'error', message: 'その部屋はありません。' });
        if (room.players.length >= 2) return send(ws, { t: 'error', message: 'その部屋は満員です。' });
        ws.ready = false;
        ws.role = room.players[0].role === 'santa' ? 'dad' : 'santa';
        for (const p of room.players) p.ready = false;
        room.players.push(ws);
        ws.code = room.code;
        send(ws, { t: 'room', code: room.code, role: ws.role });
        for (const p of room.players) send(p, { t: 'ready' });
      } else if (m.t === 'role') {
        const room = rooms.get(ws.code);
        if (!room || room.started) return;
        const want = m.role === 'santa' || m.role === 'dad' ? m.role : null;
        if (!want || ws.role === want) return;
        const otherRole = want === 'santa' ? 'dad' : 'santa';
        ws.role = want;
        for (const p of room.players) {
          if (p !== ws) p.role = otherRole;
          p.ready = false;
          send(p, { t: 'role', role: p.role });
        }
      } else if (m.t === 'relay') {
        const d = lobbyData(m.d);
        if (!d) return;
        const room = rooms.get(ws.code);
        for (const p of room?.players || []) if (p !== ws) send(p, { t: 'relay', d });
        // the match starts when both players have pressed ready
        if (room && typeof d.ready === 'boolean') {
          ws.ready = d.ready;
          if (!room.started && room.players.length === 2 && room.players.every(p => p.ready)) {
            room.started = true;
            for (const p of room.players) { p.ready = false; send(p, { t: 'start' }); }
          }
        }
      } else if (m.t === 'game') {
        const room = rooms.get(ws.code);
        if (!room?.started) return;
        const role = ws.role === 'dad' ? 'dad' : 'santa';
        const d = gameData(m.d, role);
        if (!d) return;
        for (const p of room.players) if (p !== ws) send(p, { t: 'game', d });
        if (d.k === 'end') room.started = false;
      }
    });
    ws.on('close', () => {
      leave(ws);
      const n = perIp.get(ip) - 1;
      if (n > 0) perIp.set(ip, n); else perIp.delete(ip);
    });
  });

  const timer = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
    // a room nobody joined for 30 minutes is closed
    for (const room of rooms.values()) {
      if (room.players.length < 2 && Date.now() - room.since > 30 * 60 * 1000) {
        send(room.players[0], { t: 'left' });
        rooms.delete(room.code);
      }
    }
  }, 30000);
  timer.unref();
  return wss;
}
module.exports = { attachRooms, lobbyData, gameData };
