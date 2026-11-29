import { describe, it, expect, beforeAll } from 'vitest';
import { seed } from '../server/src/database/seed';
import { FriendshipRecommendationService } from '../server/src/services/FriendshipRecommendationService';
import { DeviceService, DeviceStateMachine } from '../server/src/services/DeviceService';
import { SimulationEngine } from '../server/src/services/SimulationEngine';

describe('Bubble Network Core Unit Tests', () => {
  beforeAll(async () => {
    await seed();
  });

  describe('Device State Machine', () => {
    it('should validate valid status transitions', () => {
      expect(DeviceStateMachine.validateStatusTransition('ACTIVE', 'IDLE')).toBe(true);
      expect(DeviceStateMachine.validateStatusTransition('ACTIVE', 'UPDATING')).toBe(true);
      expect(DeviceStateMachine.validateStatusTransition('OFFLINE', 'ACTIVE')).toBe(true);
    });

    it('should reject invalid status transitions', () => {
      expect(DeviceStateMachine.validateStatusTransition('DECOMMISSIONED', 'ACTIVE')).toBe(false);
    });
  });

  describe('Friendship Recommendation Engine', () => {
    it('should calculate compatibility score between users', () => {
      const result = FriendshipRecommendationService.calculateCompatibility('usr-admin', 'usr-demo');
      expect(result.score).toBeGreaterThanOrEqual(45);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.breakdown.reasons.length).toBeGreaterThan(0);
    });

    it('should generate sorted friendship recommendations', () => {
      const recommendations = FriendshipRecommendationService.getRecommendations('usr-demo', 5);
      expect(Array.isArray(recommendations)).toBe(true);
      if (recommendations.length > 1) {
        expect(recommendations[0].compatibilityScore).toBeGreaterThanOrEqual(recommendations[1].compatibilityScore);
      }
    });
  });

  describe('B-Bot Device Registry & Simulation Engine', () => {
    it('should register a new B-Bot device with valid credentials', () => {
      const serial = `TEST-SERIAL-${Date.now()}`;
      const device = DeviceService.registerDevice('usr-admin', 'BB-2026', serial, 'Test Bot');
      expect(device.serialNumber).toBe(serial);
      expect(device.deviceState).toBe('ACTIVE');
      expect(device.safetyState).toBe('NORMAL');
    });

    it('should trigger Ron Anomaly software propagation', () => {
      const result = SimulationEngine.triggerRonAnomaly('bbot-ron', 5, 'admin');
      expect(result.affectedCount).toBeGreaterThan(0);
      expect(result.incident.title).toContain('RON ANOMALY');

      const ronDevice = DeviceService.getDeviceById('bbot-ron');
      expect(ronDevice?.safetyState).toBe('DISABLED');
    });

    it('should recover Ron Anomaly across affected fleet', () => {
      const recovery = SimulationEngine.recoverRonAnomaly('admin');
      expect(recovery.recoveredCount).toBeGreaterThan(0);

      const ronDevice = DeviceService.getDeviceById('bbot-ron');
      expect(ronDevice?.safetyState).toBe('NORMAL');
    });
  });
});
