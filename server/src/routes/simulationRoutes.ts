import express from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.js';
import { SimulationEngine } from '../services/SimulationEngine.js';

export const simulationRouter = express.Router();

simulationRouter.get('/status', authenticateToken, (req, res) => {
  res.json({
    isRunning: SimulationEngine.isRunning(),
    speedMultiplier: SimulationEngine.getSpeedMultiplier()
  });
});

simulationRouter.post('/start', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req, res) => {
  SimulationEngine.start();
  res.json({ isRunning: true });
});

simulationRouter.post('/stop', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req, res) => {
  SimulationEngine.stop();
  res.json({ isRunning: false });
});

simulationRouter.post('/speed', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req, res) => {
  const { multiplier } = req.body;
  SimulationEngine.setSpeedMultiplier(Number(multiplier) || 1);
  res.json({ speedMultiplier: SimulationEngine.getSpeedMultiplier() });
});

simulationRouter.post('/fleet', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  const count = Math.min(1000, Math.max(1, parseInt(req.body.count || '10')));
  const added = SimulationEngine.createFleet(count, req.user!.id);
  res.json({ added });
});

simulationRouter.post('/ron', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  const { sourceDeviceId, affectedDeviceCount } = req.body;
  const result = SimulationEngine.triggerRonAnomaly(sourceDeviceId, affectedDeviceCount || 25, req.user!.id);
  res.json(result);
});

simulationRouter.post('/recover', authenticateToken, requireRole(['ADMIN', 'OPERATOR', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  const result = SimulationEngine.recoverRonAnomaly(req.user!.id);
  res.json(result);
});

simulationRouter.post('/reset', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), (req: AuthenticatedRequest, res) => {
  SimulationEngine.resetSimulation(req.user!.id);
  res.json({ success: true });
});
