import { db } from '../database/db.js';
import { DeviceService } from './DeviceService.js';
import { IncidentService } from './IncidentService.js';
import { AuditService } from './AuditService.js';
import { EventBus } from './EventBus.js';

export class SimulationEngine {
  private static active = true;
  private static timer: NodeJS.Timeout | null = null;
  private static speedMultiplier = 1;
  private static baseIntervalMs = 5000;

  static isRunning(): boolean {
    return this.active;
  }

  static getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  static setSpeedMultiplier(multiplier: number) {
    this.speedMultiplier = Math.max(0.25, Math.min(10, multiplier));
    this.restartLoop();
  }

  static start() {
    if (!this.active) {
      this.active = true;
      this.restartLoop();
      AuditService.publishEvent('SIMULATION_STARTED', 'SIMULATOR', 'engine', undefined, { speedMultiplier: this.speedMultiplier });
    }
  }

  static stop() {
    this.active = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    AuditService.publishEvent('SIMULATION_STOPPED', 'SIMULATOR', 'engine', undefined, {});
  }

  private static restartLoop() {
    if (this.timer) clearInterval(this.timer);
    if (!this.active) return;

    const actualInterval = Math.max(500, Math.floor(this.baseIntervalMs / this.speedMultiplier));
    this.timer = setInterval(() => {
      this.tick();
    }, actualInterval);
  }

  private static tick() {
    if (!this.active) return;

    try {
      // 1. Random Heartbeat & Battery Drain for 2-5 active devices
      const devices = db.prepare(`SELECT id, batteryPercentage, deviceState FROM bbots WHERE connectivityState = 'ONLINE' ORDER BY RANDOM() LIMIT 5`).all() as any[];
      for (const d of devices) {
        const newBattery = Math.max(5, d.batteryPercentage - (Math.random() > 0.7 ? 1 : 0));
        DeviceService.updateDeviceState(d.id, { batteryPercentage: newBattery });
      }

      // 2. Telemetry update event broadcast
      const overview = db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN connectivityState = 'ONLINE' THEN 1 ELSE 0 END) as online FROM bbots`).get() as any;
      EventBus.publish('NETWORK_TELEMETRY', {
        onlineCount: overview.online || 0,
        totalCount: overview.total || 0,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.error('Simulation tick error:', err);
    }
  }

  static createFleet(count: number, actorId = 'admin'): number {
    const now = new Date().toISOString();
    const existingCount = (db.prepare(`SELECT COUNT(*) as count FROM bbots`).get() as any).count;
    const stmt = db.prepare(`
      INSERT INTO bbots (
        id, serialNumber, modelNumber, name, firmwareVersion, softwareVersion, deviceState, connectivityState, batteryPercentage, safetyState, aiState, faceExpression, location, latitude, longitude, lastHeartbeat, lastSeen, registrationDate, simulationOnly, createdAt, updatedAt
      ) VALUES (?, ?, 'BB-2026', ?, 'v10.0.0', 'v10.0.0', 'ACTIVE', 'ONLINE', ?, 'NORMAL', 'NORMAL', 'happy', 'Bubble City', ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const insertMany = db.transaction((qty: number) => {
      for (let i = 1; i <= qty; i++) {
        const num = existingCount + i;
        const serial = `B-BOT-${String(num).padStart(6, '0')}`;
        const id = `bbot-fleet-${Date.now()}-${i}`;
        const lat = 37.7749 + (Math.random() - 0.5) * 0.5;
        const lng = -122.4194 + (Math.random() - 0.5) * 0.5;
        const battery = 70 + Math.floor(Math.random() * 30);
        stmt.run(id, serial, `B-Bot #${num}`, battery, lat, lng, now, now, now, now, now);
      }
    });

    insertMany(count);

    AuditService.logAudit(actorId, 'CREATE_FLEET', `${count} devices`, 'SUCCESS');
    AuditService.publishEvent('FLEET_CREATED', 'SIMULATOR', 'engine', actorId, { count });
    EventBus.publish('FLEET_UPDATED', { count });

    return count;
  }

  static triggerRonAnomaly(sourceDeviceId = 'bbot-ron', affectedDeviceCount = 25, actorId = 'admin') {
    let ronDevice = DeviceService.getDeviceById(sourceDeviceId);
    if (!ronDevice) {
      ronDevice = DeviceService.getDeviceBySerial('RON-SIM-0001');
    }
    const sourceId = ronDevice ? ronDevice.id : 'bbot-ron';

    // 1. Ensure source device is in ANOMALOUS state
    db.prepare(`UPDATE bbots SET safetyState = 'DISABLED', aiState = 'ANOMALOUS', faceExpression = 'confused' WHERE id = ?`).run(sourceId);

    // 2. Select target B-Bots to simulate propagation
    const targetDevices = db.prepare(`SELECT id FROM bbots WHERE id != ? AND safetyState = 'NORMAL' LIMIT ?`).all(sourceId, affectedDeviceCount) as { id: string }[];

    const propagationTimeline: Array<{ step: number; affectedDeviceId: string }> = [];

    // Controlled transaction to set affected devices state
    let step = 1;
    for (const target of targetDevices) {
      db.prepare(`UPDATE bbots SET safetyState = 'ANOMALOUS', aiState = 'ANOMALOUS', faceExpression = 'warning' WHERE id = ?`).run(target.id);
      propagationTimeline.push({ step: step++, affectedDeviceId: target.id });
    }

    // 3. Create Incident
    const incident = IncidentService.createIncident(
      'RON ANOMALY DETECTED',
      'A simulated B-Bot has entered an anomalous software state. Safety safeguards are disabled and spreading through the mesh.',
      'CRITICAL',
      sourceId,
      targetDevices.length + 1,
      actorId
    );

    AuditService.logAudit(actorId, 'TRIGGER_RON_ANOMALY', sourceId, 'SUCCESS', { affectedCount: targetDevices.length + 1 });
    AuditService.publishEvent('ANOMALY_DETECTED', 'BBOT', sourceId, actorId, { incidentId: incident.id, propagation: propagationTimeline }, 'CRITICAL');
    EventBus.publish('ANOMALY_PROPAGATED', { incidentId: incident.id, sourceId, affectedDevices: targetDevices.map((t) => t.id) });

    return { incident, sourceId, affectedCount: targetDevices.length + 1 };
  }

  static recoverRonAnomaly(actorId = 'admin') {
    const anomalous = db.prepare(`SELECT id FROM bbots WHERE safetyState = 'ANOMALOUS' OR safetyState = 'DISABLED'`).all() as { id: string }[];

    for (const d of anomalous) {
      db.prepare(`UPDATE bbots SET safetyState = 'NORMAL', aiState = 'NORMAL', faceExpression = 'happy' WHERE id = ?`).run(d.id);
    }

    // Resolve active Ron incidents
    const incidents = db.prepare(`SELECT id FROM incidents WHERE title LIKE '%RON%' AND status = 'ACTIVE'`).all() as { id: string }[];
    for (const inc of incidents) {
      IncidentService.resolveIncident(inc.id, actorId);
    }

    AuditService.logAudit(actorId, 'RECOVER_RON_ANOMALY', `${anomalous.length} devices`, 'SUCCESS');
    AuditService.publishEvent('ANOMALY_RECOVERED', 'SIMULATOR', 'engine', actorId, { recoveredCount: anomalous.length });
    EventBus.publish('ANOMALY_RECOVERED', { recoveredCount: anomalous.length });

    return { recoveredCount: anomalous.length };
  }

  static resetSimulation(actorId = 'admin') {
    db.prepare(`UPDATE bbots SET safetyState = 'NORMAL', aiState = 'NORMAL', deviceState = 'ACTIVE', connectivityState = 'ONLINE', faceExpression = 'happy'`).run();
    db.prepare(`UPDATE incidents SET status = 'RESOLVED' WHERE status = 'ACTIVE'`).run();

    AuditService.logAudit(actorId, 'RESET_SIMULATION', 'entire network', 'SUCCESS');
    AuditService.publishEvent('SIMULATION_RESET', 'SIMULATOR', 'engine', actorId, {});
    EventBus.publish('SIMULATION_RESET', {});
  }
}
