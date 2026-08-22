import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';

import { initDb } from './database/db.js';
import { setupWebSockets } from './services/WebSocketServer.js';
import { SimulationEngine } from './services/SimulationEngine.js';

import { authRouter, userRouter, friendshipRouter } from './routes/userRoutes.js';
import { deviceRouter, networkRouter, firmwareRouter, incidentRouter, eventRouter } from './routes/deviceRoutes.js';
import { simulationRouter } from './routes/simulationRoutes.js';
import { getOpenApiSpec, getDiagnostics } from './routes/diagRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Initialize Database
initDb();

// Setup WebSocket gateway
setupWebSockets(server);

// Start Simulation Engine loop
SimulationEngine.start();

// Middleware
app.use(cors());
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests, please try again later.' } }
});
app.use('/api', limiter);

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/friends', friendshipRouter);
app.use('/api/devices', deviceRouter);
app.use('/api/network', networkRouter);
app.use('/api/firmware', firmwareRouter);
app.use('/api/incidents', incidentRouter);
app.use('/api/events', eventRouter);
app.use('/api/simulation', simulationRouter);

// OpenApi & Diagnostics
app.get('/api/openapi.json', getOpenApiSpec);
app.get('/api/diagnostics', getDiagnostics);

// Serve Static Frontend Production Assets if built
const clientDist = path.join(process.cwd(), 'dist/client');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientDist, 'index.html'));
    }
  });
}

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'An unexpected internal error occurred' : err.message
    }
  });
});

server.listen(PORT, () => {
  console.log(` Bubble Server running on http://localhost:${PORT}`);
  console.log(` WebSocket Gateway active on ws://localhost:${PORT}/ws`);
});
