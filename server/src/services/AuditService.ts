import { db } from '../database/db.js';
import { EventBus } from '../services/EventBus.js';
import { AuditLog, NetworkEvent } from '@shared/types.js';

export class AuditService {
  static logAudit(actor: string, action: string, target: string, result: 'SUCCESS' | 'FAILURE', details: Record<string, unknown> = {}) {
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toISOString();

    db.prepare(`
      INSERT INTO audit_logs (id, actor, action, target, timestamp, result, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, actor, action, target, timestamp, result, JSON.stringify(details));

    const audit: AuditLog = { id, actor, action, target, timestamp, result, details };
    EventBus.publish('AUDIT_LOG_CREATED', audit);
    return audit;
  }

  static publishEvent(eventType: string, sourceType: string, sourceId: string, actorId: string | undefined, payload: Record<string, unknown>, severity = 'INFO') {
    const id = `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO events (id, eventType, sourceType, sourceId, actorId, payload, severity, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, eventType, sourceType, sourceId, actorId || null, JSON.stringify(payload), severity, createdAt);

    const event: NetworkEvent = { id, eventType, sourceType, sourceId, actorId, payload, severity, createdAt };
    EventBus.publish('NETWORK_EVENT_CREATED', event);
    return event;
  }
}
