import { Server } from 'socket.io';
import { env } from '../config/env.js';

let ioInstance = null;

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('disconnect', () => {});
  });

  return ioInstance;
}

export function emitRealtimeEvent(eventName, payload = {}) {
  if (!ioInstance) return;
  ioInstance.emit(eventName, {
    ...payload,
    emittedAt: new Date().toISOString(),
  });
}
