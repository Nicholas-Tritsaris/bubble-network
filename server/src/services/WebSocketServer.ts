import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { EventBus } from './EventBus.js';

export function setupWebSockets(server: Server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clients = new Set<WebSocket>();

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);

    ws.send(JSON.stringify({ type: 'CONNECTED', message: 'Connected to Bubble Network WebSocket Gateway' }));

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', (err) => {
      console.error('WebSocket client error:', err);
    });
  });

  // Broadcast function to all active subscribers
  const broadcast = (type: string, payload: any) => {
    const message = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };

  // Subscribe EventBus events to WebSocket broadcast
  EventBus.subscribe('*', (data: { event: string; data: any }) => {
    broadcast(data.event, data.data);
  });

  return wss;
}
