import { db } from '../database/db.js';
import { FirmwareRelease, FirmwareStatus } from '@shared/types.js';
import { AuditService } from './AuditService.js';
import { EventBus } from './EventBus.js';

export class FirmwareService {
  static createRelease(version: string, releaseName: string, releaseNotes: string, supportedModels: string[], actorId = 'system'): FirmwareRelease {
    const id = `fw-${Date.now()}`;
    const checksum = `sha256-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO firmware_releases (id, version, releaseName, releaseNotes, checksum, supportedModels, rolloutPercentage, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 0, 'DRAFT', ?)
    `).run(id, version, releaseName, releaseNotes, checksum, JSON.stringify(supportedModels), now);

    AuditService.logAudit(actorId, 'CREATE_FIRMWARE', version, 'SUCCESS', { releaseId: id });
    AuditService.publishEvent('FIRMWARE_RELEASED', 'FIRMWARE', id, actorId, { version, releaseName });

    return this.getReleaseById(id)!;
  }

  static getReleaseById(id: string): FirmwareRelease | undefined {
    const raw = db.prepare(`SELECT * FROM firmware_releases WHERE id = ?`).get(id) as any;
    if (!raw) return undefined;
    return {
      ...raw,
      supportedModels: JSON.parse(raw.supportedModels || '[]')
    };
  }

  static listReleases(): FirmwareRelease[] {
    const rows = db.prepare(`SELECT * FROM firmware_releases ORDER BY createdAt DESC`).all() as any[];
    return rows.map((r) => ({
      ...r,
      supportedModels: JSON.parse(r.supportedModels || '[]')
    }));
  }

  static startRollout(id: string, percentage: number, actorId = 'admin'): FirmwareRelease {
    const release = this.getReleaseById(id);
    if (!release) throw new Error('Firmware release not found');

    db.prepare(`UPDATE firmware_releases SET status = 'ROLLOUT', rolloutPercentage = ? WHERE id = ?`).run(percentage, id);

    AuditService.logAudit(actorId, 'START_FIRMWARE_ROLLOUT', release.version, 'SUCCESS', { percentage });
    AuditService.publishEvent('UPDATE_STARTED', 'FIRMWARE', id, actorId, { version: release.version, percentage });
    EventBus.publish('FIRMWARE_UPDATED', { id, percentage, status: 'ROLLOUT' });

    return this.getReleaseById(id)!;
  }

  static pauseRollout(id: string, actorId = 'admin'): FirmwareRelease {
    const release = this.getReleaseById(id);
    if (!release) throw new Error('Firmware release not found');

    db.prepare(`UPDATE firmware_releases SET status = 'PAUSED' WHERE id = ?`).run(id);

    AuditService.logAudit(actorId, 'PAUSE_FIRMWARE_ROLLOUT', release.version, 'SUCCESS');
    EventBus.publish('FIRMWARE_UPDATED', { id, status: 'PAUSED' });

    return this.getReleaseById(id)!;
  }

  static rollback(id: string, targetVersion: string, actorId = 'admin'): FirmwareRelease {
    const release = this.getReleaseById(id);
    if (!release) throw new Error('Firmware release not found');

    db.prepare(`UPDATE firmware_releases SET status = 'ROLLED_BACK' WHERE id = ?`).run(id);

    // Rollback target devices
    db.prepare(`UPDATE bbots SET firmwareVersion = ?, deviceState = 'ACTIVE' WHERE firmwareVersion = ?`).run(targetVersion, release.version);

    AuditService.logAudit(actorId, 'ROLLBACK_FIRMWARE', release.version, 'SUCCESS', { targetVersion });
    AuditService.publishEvent('UPDATE_FAILED', 'FIRMWARE', id, actorId, { version: release.version, targetVersion });
    EventBus.publish('FIRMWARE_UPDATED', { id, status: 'ROLLED_BACK', targetVersion });

    return this.getReleaseById(id)!;
  }
}
