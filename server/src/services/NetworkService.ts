import { db } from '../database/db.js';
import { NetworkOverview } from '@shared/types.js';

export class NetworkService {
  static getOverview(): NetworkOverview {
    const counts = db.prepare(`
      SELECT
        COUNT(*) as totalDevices,
        SUM(CASE WHEN connectivityState = 'ONLINE' THEN 1 ELSE 0 END) as onlineDevices,
        SUM(CASE WHEN connectivityState = 'OFFLINE' THEN 1 ELSE 0 END) as offlineDevices,
        SUM(CASE WHEN deviceState = 'UPDATING' THEN 1 ELSE 0 END) as updatingDevices,
        SUM(CASE WHEN deviceState = 'ERROR' THEN 1 ELSE 0 END) as errorDevices,
        SUM(CASE WHEN deviceState = 'LOCKED' THEN 1 ELSE 0 END) as lockedDevices,
        SUM(CASE WHEN safetyState = 'ANOMALOUS' OR aiState = 'ANOMALOUS' THEN 1 ELSE 0 END) as anomalousDevices,
        AVG(batteryPercentage) as averageBattery
      FROM bbots
    `).get() as any;

    const activeUsers = (db.prepare(`SELECT COUNT(*) as count FROM users WHERE status = 'ACTIVE'`).get() as any).count;
    const activeIncidents = (db.prepare(`SELECT COUNT(*) as count FROM incidents WHERE status = 'ACTIVE'`).get() as any).count;
    const latestFirmware = (db.prepare(`SELECT version FROM firmware_releases ORDER BY version DESC LIMIT 1`).get() as any)?.version || 'v10.0.0';

    const online = counts.onlineDevices || 0;
    const total = counts.totalDevices || 1;
    const networkHealthPercentage = Number(((online / total) * 100).toFixed(1));

    return {
      totalDevices: counts.totalDevices || 0,
      onlineDevices: online,
      offlineDevices: counts.offlineDevices || 0,
      updatingDevices: counts.updatingDevices || 0,
      errorDevices: counts.errorDevices || 0,
      lockedDevices: counts.lockedDevices || 0,
      anomalousDevices: counts.anomalousDevices || 0,
      averageBattery: Math.round(counts.averageBattery || 0),
      averageLatency: 24, // simulated average ms
      activeUsers,
      activeIncidents,
      currentFirmwareVersion: latestFirmware,
      networkHealthPercentage
    };
  }

  static getTopologyGraph() {
    const devices = db.prepare(`SELECT id, serialNumber, name, deviceState, connectivityState, safetyState FROM bbots LIMIT 100`).all();
    const users = db.prepare(`SELECT id, displayName, primaryBbotId FROM users LIMIT 100`).all();

    const nodes = [
      { id: 'cloud', label: 'BUBBLE CLOUD', type: 'CORE' },
      { id: 'user-service', label: 'User Service', type: 'SERVICE' },
      { id: 'social-service', label: 'Social Graph', type: 'SERVICE' },
      { id: 'firmware-service', label: 'Firmware Service', type: 'SERVICE' }
    ];

    const edges: any[] = [
      { source: 'cloud', target: 'user-service', label: 'MANAGED_BY' },
      { source: 'cloud', target: 'social-service', label: 'SYNCED_WITH' },
      { source: 'cloud', target: 'firmware-service', label: 'UPDATED_BY' }
    ];

    for (const d of devices as any[]) {
      nodes.push({
        id: d.id,
        label: `${d.name} (${d.serialNumber})`,
        type: d.safetyState === 'ANOMALOUS' ? 'ANOMALOUS_BOT' : 'BBOT'
      });
      edges.push({ source: 'cloud', target: d.id, label: 'CONNECTED_TO' });
    }

    return { nodes, edges };
  }
}
