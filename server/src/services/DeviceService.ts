import { db } from '../database/db.js';
import { BBot, DeviceStatus, SafetyState, AiState, FaceExpression, ConnectivityState } from '@shared/types.js';
import { AuditService } from './AuditService.js';
import { EventBus } from './EventBus.js';

export class DeviceStateMachine {
  private static validStatusTransitions: Record<DeviceStatus, DeviceStatus[]> = {
    ACTIVE: ['IDLE', 'UPDATING', 'ERROR', 'LOCKED', 'MAINTENANCE', 'OFFLINE'],
    IDLE: ['ACTIVE', 'UPDATING', 'OFFLINE', 'LOCKED'],
    OFFLINE: ['ACTIVE', 'MAINTENANCE', 'DECOMMISSIONED'],
    UPDATING: ['ACTIVE', 'ERROR', 'OFFLINE'],
    ERROR: ['ACTIVE', 'MAINTENANCE', 'OFFLINE', 'LOCKED'],
    LOCKED: ['ACTIVE', 'OFFLINE', 'MAINTENANCE'],
    MAINTENANCE: ['ACTIVE', 'OFFLINE', 'DECOMMISSIONED'],
    DECOMMISSIONED: []
  };

  static validateStatusTransition(current: DeviceStatus, next: DeviceStatus): boolean {
    if (current === next) return true;
    return this.validStatusTransitions[current]?.includes(next) ?? false;
  }
}

export class DeviceService {
  static getDeviceById(id: string): BBot | undefined {
    const raw = db.prepare(`SELECT * FROM bbots WHERE id = ?`).get(id) as any;
    if (!raw) return undefined;
    return {
      ...raw,
      simulationOnly: Boolean(raw.simulationOnly)
    };
  }

  static getDeviceBySerial(serialNumber: string): BBot | undefined {
    const raw = db.prepare(`SELECT * FROM bbots WHERE serialNumber = ?`).get(serialNumber) as any;
    if (!raw) return undefined;
    return {
      ...raw,
      simulationOnly: Boolean(raw.simulationOnly)
    };
  }

  static registerDevice(ownerUserId: string, modelNumber: string, serialNumber: string, name?: string): BBot {
    const existing = this.getDeviceBySerial(serialNumber);
    if (existing) {
      throw new Error(`Device with serial number ${serialNumber} already exists`);
    }

    const id = `bbot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const bbotName = name || `B-Bot ${serialNumber.substring(serialNumber.length - 4)}`;

    db.prepare(`
      INSERT INTO bbots (
        id, serialNumber, modelNumber, name, ownerUserId, firmwareVersion, softwareVersion,
        deviceState, connectivityState, batteryPercentage, safetyState, aiState, faceExpression,
        location, latitude, longitude, lastHeartbeat, lastSeen, registrationDate, simulationOnly, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, 'v10.0.0', 'v10.0.0', 'ACTIVE', 'ONLINE', 100, 'NORMAL', 'NORMAL', 'happy', 'Bubble City', 37.7749, -122.4194, ?, ?, ?, 0, ?, ?)
    `).run(id, serialNumber, modelNumber, bbotName, ownerUserId, now, now, now, now, now);

    if (ownerUserId) {
      db.prepare(`UPDATE users SET primaryBbotId = ? WHERE id = ?`).run(id, ownerUserId);
    }

    const device = this.getDeviceById(id)!;
    AuditService.logAudit(ownerUserId || 'system', 'REGISTER_DEVICE', serialNumber, 'SUCCESS', { deviceId: id });
    AuditService.publishEvent('DEVICE_REGISTERED', 'BBOT', id, ownerUserId, { serialNumber, modelNumber });
    EventBus.publish('DEVICE_CHANGED', device);

    return device;
  }

  static updateDeviceState(id: string, updates: {
    deviceState?: DeviceStatus;
    connectivityState?: ConnectivityState;
    batteryPercentage?: number;
    safetyState?: SafetyState;
    aiState?: AiState;
    faceExpression?: FaceExpression;
    firmwareVersion?: string;
    softwareVersion?: string;
    location?: string;
  }): BBot {
    const current = this.getDeviceById(id);
    if (!current) throw new Error('Device not found');

    if (updates.deviceState && !DeviceStateMachine.validateStatusTransition(current.deviceState, updates.deviceState)) {
      throw new Error(`Invalid status transition from ${current.deviceState} to ${updates.deviceState}`);
    }

    const nextState = updates.deviceState ?? current.deviceState;
    const nextConn = updates.connectivityState ?? current.connectivityState;
    const nextBattery = updates.batteryPercentage ?? current.batteryPercentage;
    const nextSafety = updates.safetyState ?? current.safetyState;
    const nextAi = updates.aiState ?? current.aiState;
    const nextFace = updates.faceExpression ?? current.faceExpression;
    const nextFw = updates.firmwareVersion ?? current.firmwareVersion;
    const nextSw = updates.softwareVersion ?? current.softwareVersion;
    const nextLoc = updates.location ?? current.location;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE bbots SET
        deviceState = ?, connectivityState = ?, batteryPercentage = ?, safetyState = ?, aiState = ?, faceExpression = ?, firmwareVersion = ?, softwareVersion = ?, location = ?, lastHeartbeat = ?, lastSeen = ?, updatedAt = ?
      WHERE id = ?
    `).run(nextState, nextConn, nextBattery, nextSafety, nextAi, nextFace, nextFw, nextSw, nextLoc, now, now, now, id);

    const updated = this.getDeviceById(id)!;
    EventBus.publish('DEVICE_CHANGED', updated);

    if (current.safetyState !== nextSafety) {
      AuditService.publishEvent('SAFETY_CHANGED', 'BBOT', id, undefined, { oldSafety: current.safetyState, newSafety: nextSafety }, nextSafety === 'ANOMALOUS' ? 'WARNING' : 'INFO');
    }

    return updated;
  }

  static deregisterDevice(id: string, actorId: string): void {
    const device = this.getDeviceById(id);
    if (!device) throw new Error('Device not found');

    db.prepare(`UPDATE users SET primaryBbotId = NULL WHERE primaryBbotId = ?`).run(id);
    db.prepare(`DELETE FROM bbots WHERE id = ?`).run(id);

    AuditService.logAudit(actorId, 'DEREGISTER_DEVICE', device.serialNumber, 'SUCCESS', { deviceId: id });
    AuditService.publishEvent('DEVICE_REMOVED', 'BBOT', id, actorId, { serialNumber: device.serialNumber });
    EventBus.publish('DEVICE_DELETED', { id });
  }
}
