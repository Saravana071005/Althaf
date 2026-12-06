import http from 'node:http';
import { createExpressApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { seedInitialDatabase } from './services/seedService.js';
import { initSocketServer } from './services/socketService.js';

async function bootstrap() {
  const app = createExpressApp();
  const server = http.createServer(app);
  initSocketServer(server);

  const dbConnected = await connectDatabase();
  if (dbConnected) {
    try {
      await seedInitialDatabase();
      console.log('[Seed] Initial database verification complete.');
    } catch (seedErr) {
      console.error('[Seed] Initial seed failed:', seedErr.message);
    }
  }

  server.listen(env.port, () => {
    console.log(`[Server] ALTAF FOOD COURT API running on http://localhost:${env.port}`);
  });
}

bootstrap();
