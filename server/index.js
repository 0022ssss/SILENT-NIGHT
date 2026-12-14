const { createServer } = require('./app');
const { createDb } = require('./db');

const db = createDb(process.env.DATABASE_URL);
if (!db) console.warn('DATABASE_URL is not set: the game and lobby work, player data is not saved.');
else db.init().then(() => console.log('database ready'), err => console.error('database not ready:', err.message));

const { server, wss } = createServer({ db });
const port = Number(process.env.PORT) || 3000;
server.listen(port, '0.0.0.0', () => console.log('SILENT NIGHT on port ' + port));

// Render sends SIGTERM before replacing the instance.
process.on('SIGTERM', () => {
  for (const ws of wss.clients) ws.close(1001, 'restarting');
  server.close(async () => { await db?.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
});
