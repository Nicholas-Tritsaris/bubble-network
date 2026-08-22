import { Request, Response } from 'express';
import { db } from '../database/db.js';
import { NetworkService } from '../services/NetworkService.js';
import { SimulationEngine } from '../services/SimulationEngine.js';

export function getOpenApiSpec(req: Request, res: Response) {
  const spec = {
    openapi: '3.0.0',
    info: {
      title: 'Bubble Network Cloud Platform API',
      version: '1.0.0',
      description: 'Technical reconstruction inspired by the fictional Bubble ecosystem and B-Bot cloud infrastructure.'
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Local Development Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    paths: {
      '/auth/login': {
        post: {
          summary: 'User Login',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } } } } }
          },
          responses: {
            200: { description: 'Successful authentication' },
            401: { description: 'Invalid credentials' }
          }
        }
      },
      '/devices': {
        get: {
          summary: 'List B-Bots',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } }
          ],
          responses: { 200: { description: 'Paginated list of B-Bot devices' } }
        }
      },
      '/devices/register': {
        post: {
          summary: 'Register B-Bot',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { modelNumber: { type: 'string' }, serialNumber: { type: 'string' } } } } }
          },
          responses: { 201: { description: 'Device registered successfully' } }
        }
      },
      '/network/overview': {
        get: {
          summary: 'Get Network Health Overview',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Aggregated real-time stats of B-Bot network' } }
        }
      },
      '/simulation/ron': {
        post: {
          summary: 'Trigger Ron Anomaly Simulation',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { sourceDeviceId: { type: 'string' }, affectedDeviceCount: { type: 'integer' } } } } }
          },
          responses: { 200: { description: 'Ron anomaly propagation triggered' } }
        }
      }
    }
  };

  res.json(spec);
}

export function getDiagnostics(req: Request, res: Response) {
  const memoryUsage = process.memoryUsage();
  const dbStats = db.prepare(`SELECT COUNT(*) as totalDevices FROM bbots`).get() as any;
  const overview = NetworkService.getOverview();

  res.json({
    diagnostics: {
      systemUptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rssMb: Math.round(memoryUsage.rss / 1024 / 1024),
        heapTotalMb: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        heapUsedMb: Math.round(memoryUsage.heapUsed / 1024 / 1024)
      },
      simulationEngine: {
        isRunning: SimulationEngine.isRunning(),
        speedMultiplier: SimulationEngine.getSpeedMultiplier()
      },
      database: {
        path: process.env.DATABASE_PATH || './data/bubble.db',
        totalDevices: dbStats.totalDevices
      },
      network: overview
    }
  });
}
