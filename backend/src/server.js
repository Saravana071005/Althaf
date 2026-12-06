import http from 'node:http';
import app from './app.js';
import { ensureDatabaseReady } from './config/db.js';
import { env } from './config/env.js';
import { seedInitialDatabase } from './services/seedService.js';
import { initSocketServer } from './services/socketService.js';

if (!process.env.VERCEL) {
  const server = http.createServer(app);
  initSocketServer(server);

  ensureDatabaseReady(seedInitialDatabase)
    .then((connected) => {
      if (connected) {
        console.log('[Seed] Initial database verification complete.');
      }
    })
    .catch((err) => {
      console.error('[Bootstrap] Startup database warning:', err.message);
    });

  server.listen(env.port, () => {
    console.log(`[Server] ALTAF FOOD COURT API running on http://localhost:${env.port}`);
  });
}

export default app;
