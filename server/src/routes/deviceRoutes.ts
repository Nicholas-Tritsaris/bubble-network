import express from 'express';
import { db } from '../database/db.js';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.js';
import { DeviceService } from '../services/DeviceService.js';
import { FirmwareService } from '../services/FirmwareService.js';
import { IncidentService } from '../services/IncidentService.js';
import { NetworkService } from '../services/NetworkService.js';
import { AuditService } from '../services/AuditService.js';
import { CommandType } from '@shared/types.js';

export const deviceRouter = express.Router();
export const networkRouter = express.Router();
export const firmwareRouter = express.Router();
export const incidentRouter = express.Router();
export const eventRouter = express.Router();

// --- Device Routes ---
deviceRouter.get('/', authenticateToken, (req, res) => {
  const page = parseInt(req.query.page as string || '1');
  const limit = Math.min(100, parseInt(req.query.limit as string || '20'));
  const offset = (page - 1) * limit;

  const search = req.query.search as string;
  const status = req.query.status as string;

  let query = `SELECT * FROM bbots WHERE 1=1`;
  const params: any[] = [];

  if (search) {
    query += ` AND (serialNumber LIKE ? OR name LIKE ? OR location LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (status) {
    query += ` AND deviceState = ?`;
    params.push(status);
  }

  const countRow = db.prepare(query.replace('SELECT *', 'SELECT COUNT(*) as count')).get(...params) as any;
  const total = countRow ? countRow.count : 0;

  query += ` ORDER BY createdAt DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const devices = db.prepare(query).all(...params).map((d: any) => ({
    ...d,
    simulationOnly: Boolean(d.simulationOnly)
  }));

  res.json({ devices, total, page, limit, totalPages: Math.ceil(total / limit) });
});

deviceRouter.get('/:id', authenticateToken, (req, res) => {
  const device = DeviceService.getDeviceById(req.params.id);
  if (!device) return res.status(404).json({ error: { code: 'DEVICE_NOT_FOUND', message: 'Device not found' } });

  const commands = db.prepare(`SELECT * FROM device_commands WHERE deviceId = ? ORDER BY createdAt DESC LIMIT 10`).all(req.params.id);
  const events = db.prepare(`SELECT * FROM events WHERE sourceId = ? ORDER BY createdAt DESC LIMIT 10`).all(req.params.id);

  res.json({ device, commands, events });
});

deviceRouter.post('/register', authenticateToken, (req: AuthenticatedRequest, res) => {
  try {
    const { modelNumber, serialNumber, name } = req.body;
    if (!modelNumber || !serialNumber) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'modelNumber and serialNumber required' } });
    }

    const device = DeviceService.registerDevice(req.user!.id, modelNumber, serialNumber, name);
    res.status(201).json({ device });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'REGISTRATION_FAILED', message: err.message } });
  }
});

deviceRouter.post('/:id/commands', authenticateToken, (req: AuthenticatedRequest, res) => {
  try {
    const { commandType, payload } = req.body as { commandType: CommandType; payload?: Record<string, unknown> };
    const device = DeviceService.getDeviceById(req.params.id);
    if (!device) return res.status(404).json({ error: { code: 'DEVICE_NOT_FOUND', message: 'Device not found' } });

    const commandId = `cmd-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO device_commands (id, deviceId, commandType, payload, status, createdAt)
      VALUES (?, ?, ?, ?, 'QUEUED', ?)
    `).run(commandId, device.id, commandType, JSON.stringify(payload || {}), now);

    // Dynamic execution feedback: change face expression / state
    let newFace = device.faceExpression;
    if (commandType === 'PING' || commandType === 'REQUEST_STATUS') newFace = 'thinking';
    else if (commandType === 'PLAY_MEDIA' || commandType === 'START_GAME') newFace = 'excited';
    else if (commandType === 'ENTER_SAFE_MODE' || commandType === 'LOCK_DEVICE') newFace = 'warning';

    DeviceService.updateDeviceState(device.id, { faceExpression: newFace });

    AuditService.logAudit(req.user!.username, `EXECUTE_COMMAND_${commandType}`, device.serialNumber, 'SUCCESS', { commandId, payload });

    res.status(202).json({ commandId, status: 'QUEUED', message: `Command ${commandType} queued for device ${device.serialNumber}` });
  } catch (err: any) {
    res.status(500).json({ error: { code: 'COMMAND_FAILED', message: err.message } });
  }
});

deviceRouter.delete('/:id', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  try {
    DeviceService.deregisterDevice(req.params.id, req.user!.id);
    res.json({ success: true, message: 'Device deregistered successfully' });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'DELETE_FAILED', message: err.message } });
  }
});

// --- Network Routes ---
networkRouter.get('/overview', authenticateToken, (req, res) => {
  res.json(NetworkService.getOverview());
});

networkRouter.get('/topology', authenticateToken, (req, res) => {
  res.json(NetworkService.getTopologyGraph());
});

// --- Firmware Routes ---
firmwareRouter.get('/', authenticateToken, (req, res) => {
  res.json({ releases: FirmwareService.listReleases() });
});

firmwareRouter.post('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  try {
    const { version, releaseName, releaseNotes, supportedModels } = req.body;
    const release = FirmwareService.createRelease(version, releaseName, releaseNotes, supportedModels || ['BB-2021', 'BB-2026'], req.user!.id);
    res.status(201).json({ release });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'CREATE_FIRMWARE_FAILED', message: err.message } });
  }
});

firmwareRouter.post('/:id/rollout', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  try {
    const percentage = req.body.percentage || 10;
    const release = FirmwareService.startRollout(req.params.id, percentage, req.user!.id);
    res.json({ release });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'ROLLOUT_FAILED', message: err.message } });
  }
});

firmwareRouter.post('/:id/rollback', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  try {
    const targetVersion = req.body.targetVersion || 'v10.0.0';
    const release = FirmwareService.rollback(req.params.id, targetVersion, req.user!.id);
    res.json({ release });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'ROLLBACK_FAILED', message: err.message } });
  }
});

// --- Incident Routes ---
incidentRouter.get('/', authenticateToken, (req, res) => {
  res.json({ incidents: IncidentService.listIncidents() });
});

incidentRouter.post('/:id/resolve', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  try {
    const incident = IncidentService.resolveIncident(req.params.id, req.user!.id);
    res.json({ incident });
  } catch (err: any) {
    res.status(400).json({ error: { code: 'RESOLVE_FAILED', message: err.message } });
  }
});

// --- Events & Audit Logs ---
eventRouter.get('/', authenticateToken, (req, res) => {
  const events = db.prepare(`SELECT * FROM events ORDER BY createdAt DESC LIMIT 50`).all().map((e: any) => ({
    ...e,
    payload: JSON.parse(e.payload || '{}')
  }));
  const auditLogs = db.prepare(`SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 50`).all().map((a: any) => ({
    ...a,
    details: JSON.parse(a.details || '{}')
  }));
  res.json({ events, auditLogs });
});
