import { db } from '../database/db.js';
import { Incident, IncidentSeverity, IncidentStatus } from '@shared/types.js';
import { AuditService } from './AuditService.js';
import { EventBus } from './EventBus.js';

export class IncidentService {
  static createIncident(title: string, description: string, severity: IncidentSeverity, sourceDeviceId: string, affectedDeviceCount: number, actorId = 'system'): Incident {
    const id = `inc-${Date.now()}`;
    const now = new Date().toISOString();
    const timeline = JSON.stringify([{ timestamp: now, event: 'Incident created', actor: actorId }]);

    db.prepare(`
      INSERT INTO incidents (id, title, description, severity, sourceDeviceId, affectedDeviceCount, status, createdAt, timeline)
      VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `).run(id, title, description, severity, sourceDeviceId, affectedDeviceCount, now, timeline);

    const incident = this.getIncidentById(id)!;
    AuditService.logAudit(actorId, 'CREATE_INCIDENT', id, 'SUCCESS', { title, severity });
    AuditService.publishEvent('INCIDENT_CREATED', 'INCIDENT', id, actorId, { title, severity, sourceDeviceId }, severity === 'CRITICAL' || severity === 'HIGH' ? 'CRITICAL' : 'WARNING');
    EventBus.publish('INCIDENT_CHANGED', incident);

    return incident;
  }

  static getIncidentById(id: string): Incident | undefined {
    const raw = db.prepare(`SELECT * FROM incidents WHERE id = ?`).get(id) as any;
    if (!raw) return undefined;
    return {
      ...raw,
      timeline: JSON.parse(raw.timeline || '[]')
    };
  }

  static listIncidents(): Incident[] {
    const rows = db.prepare(`SELECT * FROM incidents ORDER BY createdAt DESC`).all() as any[];
    return rows.map((r) => ({
      ...r,
      timeline: JSON.parse(r.timeline || '[]')
    }));
  }

  static resolveIncident(id: string, actorId = 'admin'): Incident {
    const incident = this.getIncidentById(id);
    if (!incident) throw new Error('Incident not found');

    const now = new Date().toISOString();
    const timeline = [...incident.timeline, { timestamp: now, event: 'Incident resolved', actor: actorId }];

    db.prepare(`UPDATE incidents SET status = 'RESOLVED', resolvedAt = ?, timeline = ? WHERE id = ?`).run(now, JSON.stringify(timeline), id);

    const updated = this.getIncidentById(id)!;
    AuditService.logAudit(actorId, 'RESOLVE_INCIDENT', id, 'SUCCESS');
    AuditService.publishEvent('INCIDENT_RESOLVED', 'INCIDENT', id, actorId, { title: updated.title });
    EventBus.publish('INCIDENT_CHANGED', updated);

    return updated;
  }
}
