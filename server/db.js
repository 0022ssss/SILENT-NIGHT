// PostgreSQL (Neon). The connection string comes only from DATABASE_URL.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createDb(url) {
  if (!url) return null;
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 });
  // Neon closes idle connections when it sleeps; this must not crash the server.
  pool.on('error', err => console.error('database connection lost:', err.message));

  let ready = null;
  async function migrate() {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(727001)');
      await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
      const dir = path.join(__dirname, 'migrations');
      for (const name of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
        const done = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
        if (done.rowCount) continue;
        await client.query(fs.readFileSync(path.join(dir, name), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        console.log('migration applied:', name);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
  // Runs once; if it fails (database not reachable yet) the next request tries again.
  const init = () => (ready ||= migrate().catch(err => { ready = null; throw err; }));

  return {
    init,
    async createPlayer(name) {
      await init();
      const id = crypto.randomUUID();
      const token = crypto.randomBytes(32).toString('base64url');
      await pool.query('INSERT INTO players (id, token_hash, name) VALUES ($1, $2, $3)', [id, sha256(token), name]);
      return { id, token, name };
    },
    async renamePlayer(id, token, name) {
      if (!UUID.test(id) || typeof token !== 'string' || token.length > 200) return null;
      await init();
      const r = await pool.query('UPDATE players SET name = $3, updated_at = now() WHERE id = $1 AND token_hash = $2', [id, sha256(token), name]);
      return r.rowCount ? { id, name } : null;
    },
    // false when the player or token is wrong; a run can be recorded only once
    async addScore(id, token, run, role, ms) {
      if (!UUID.test(id) || typeof token !== 'string' || token.length > 200) return false;
      await init();
      const me = await pool.query('SELECT 1 FROM players WHERE id = $1 AND token_hash = $2', [id, sha256(token)]);
      if (!me.rowCount) return false;
      await pool.query('INSERT INTO scores (run, player_id, role, time_ms) VALUES ($1, $2, $3, $4) ON CONFLICT (run) DO NOTHING', [run, id, role, ms]);
      return true;
    },
    // best time of each player, fastest first
    async topScores(role, limit = 10) {
      await init();
      const r = await pool.query(
        'SELECT p.name, min(s.time_ms)::int AS ms FROM scores s JOIN players p ON p.id = s.player_id WHERE s.role = $1 GROUP BY p.id, p.name ORDER BY ms, p.name LIMIT $2',
        [role, limit]);
      return r.rows;
    },
    close: () => pool.end(),
  };
}
module.exports = { createDb };
