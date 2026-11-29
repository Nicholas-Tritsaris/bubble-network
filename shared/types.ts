export type UserRole = 'USER' | 'SUPPORT' | 'OPERATOR' | 'ADMIN' | 'SUPER_ADMIN';

export type DeviceStatus = 'ACTIVE' | 'IDLE' | 'OFFLINE' | 'UPDATING' | 'ERROR' | 'LOCKED' | 'MAINTENANCE' | 'DECOMMISSIONED';
export type ConnectivityState = 'ONLINE' | 'OFFLINE' | 'DEGRADED' | 'CONNECTING';
export type SafetyState = 'NORMAL' | 'RESTRICTED' | 'EMERGENCY' | 'DISABLED' | 'ANOMALOUS';
export type AiState = 'NORMAL' | 'LEARNING' | 'PROCESSING' | 'ERROR' | 'ANOMALOUS';

export type FaceExpression = 'neutral' | 'happy' | 'sad' | 'confused' | 'thinking' | 'excited' | 'warning' | 'error' | 'sleeping';

export type CommandStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export type CommandType =
  | 'PING'
  | 'REQUEST_STATUS'
  | 'PLAY_MEDIA'
  | 'START_GAME'
  | 'TAKE_PHOTO'
  | 'START_LIVESTREAM_SIMULATION'
  | 'MOVE_TO'
  | 'ENTER_SAFE_MODE'
  | 'LOCK_DEVICE'
  | 'UNLOCK_DEVICE'
  | 'RESTART_SIMULATION'
  | 'SYNC_PROFILE'
  | 'CHECK_UPDATE'
  | 'ENTER_MAINTENANCE';

export type FirmwareStatus = 'DRAFT' | 'STAGED' | 'ROLLOUT' | 'PAUSED' | 'COMPLETED' | 'ROLLED_BACK';

export type IncidentSeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'ACTIVE' | 'INVESTIGATING' | 'MITIGATED' | 'RESOLVED';

export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'BLOCKED' | 'REJECTED';

export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  ageCategory?: string;
  primaryBbotId?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  lastSeenAt: string;
}

export interface UserPreferences {
  id: string;
  userId: string;
  interests: string[];
  favoriteGames: string[];
  favoriteMusic: string[];
  favoriteMedia: string[];
  personalityTraits: string[];
  preferredActivities: string[];
  privacySettings: Record<string, unknown>;
  bbotNickname?: string;
  voicePreference?: string;
  notificationPreferences?: Record<string, boolean>;
  profileVersion: number;
}

export interface Interest {
  id: string;
  name: string;
  category: string;
  createdAt: string;
}

export interface UserInterest {
  userId: string;
  interestId: string;
  weight: number;
  source: string;
}

export interface Friendship {
  id: string;
  userAId: string;
  userBId: string;
  status: FriendshipStatus;
  compatibilityScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface BBot {
  id: string;
  serialNumber: string;
  modelNumber: string;
  name: string;
  ownerUserId?: string;
  firmwareVersion: string;
  softwareVersion: string;
  deviceState: DeviceStatus;
  connectivityState: ConnectivityState;
  batteryPercentage: number;
  safetyState: SafetyState;
  aiState: AiState;
  faceExpression: FaceExpression;
  location: string;
  latitude: number;
  longitude: number;
  lastHeartbeat: string;
  lastSeen: string;
  registrationDate: string;
  simulationOnly?: boolean;
  createdAt: string;
  updatedAt: string;
  telemetry?: Telemetry;
}

export interface Telemetry {
  deviceId: string;
  battery: number;
  signalStrength: number;
  latency: number;
  temperature: number;
  cpuLoad: number;
  memoryUsage: number;
  timestamp: string;
}

export interface DeviceCommand {
  id: string;
  deviceId: string;
  commandType: CommandType;
  payload?: Record<string, unknown>;
  status: CommandStatus;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface FirmwareRelease {
  id: string;
  version: string;
  releaseName: string;
  releaseNotes: string;
  checksum: string;
  supportedModels: string[];
  rolloutPercentage: number;
  status: FirmwareStatus;
  createdAt: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  sourceDeviceId: string;
  affectedDeviceCount: number;
  status: IncidentStatus;
  createdAt: string;
  resolvedAt?: string;
  timeline: Array<{
    timestamp: string;
    event: string;
    actor?: string;
  }>;
}

export interface NetworkEvent {
  id: string;
  eventType: string;
  sourceType: string;
  sourceId: string;
  actorId?: string;
  payload: Record<string, unknown>;
  severity: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  result: 'SUCCESS' | 'FAILURE';
  details?: Record<string, unknown>;
}

export interface NetworkOverview {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  updatingDevices: number;
  errorDevices: number;
  lockedDevices: number;
  anomalousDevices: number;
  averageBattery: number;
  averageLatency: number;
  activeUsers: number;
  activeIncidents: number;
  currentFirmwareVersion: string;
  networkHealthPercentage: number;
}

export interface FriendshipRecommendation {
  user: User;
  compatibilityScore: number;
  breakdown: {
    sharedInterests: string[];
    sharedGames: string[];
    sharedMusic: string[];
    mutualFriendsCount: number;
    reasons: string[];
  };
}
