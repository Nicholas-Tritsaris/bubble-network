import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_PATH || './data/bubble.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      displayName TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER',
      avatarUrl TEXT,
      ageCategory TEXT DEFAULT 'Teens',
      primaryBbotId TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      lastSeenAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY,
      userId TEXT UNIQUE NOT NULL,
      interests TEXT NOT NULL DEFAULT '[]',
      favoriteGames TEXT NOT NULL DEFAULT '[]',
      favoriteMusic TEXT NOT NULL DEFAULT '[]',
      favoriteMedia TEXT NOT NULL DEFAULT '[]',
      personalityTraits TEXT NOT NULL DEFAULT '[]',
      preferredActivities TEXT NOT NULL DEFAULT '[]',
      privacySettings TEXT NOT NULL DEFAULT '{}',
      bbotNickname TEXT,
      voicePreference TEXT DEFAULT 'Friendly',
      notificationPreferences TEXT NOT NULL DEFAULT '{}',
      profileVersion INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS interests (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_interests (
      userId TEXT NOT NULL,
      interestId TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 1.0,
      source TEXT NOT NULL DEFAULT 'user_selected',
      PRIMARY KEY (userId, interestId),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (interestId) REFERENCES interests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      userAId TEXT NOT NULL,
      userBId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      compatibilityScore REAL NOT NULL DEFAULT 0.0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (userAId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (userBId) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT unique_friendship UNIQUE (userAId, userBId)
    );

    CREATE TABLE IF NOT EXISTS bbots (
      id TEXT PRIMARY KEY,
      serialNumber TEXT UNIQUE NOT NULL,
      modelNumber TEXT NOT NULL,
      name TEXT NOT NULL,
      ownerUserId TEXT,
      firmwareVersion TEXT NOT NULL DEFAULT 'v1.0.0',
      softwareVersion TEXT NOT NULL DEFAULT 'v1.0.0',
      deviceState TEXT NOT NULL DEFAULT 'ACTIVE',
      connectivityState TEXT NOT NULL DEFAULT 'ONLINE',
      batteryPercentage INTEGER NOT NULL DEFAULT 100,
      safetyState TEXT NOT NULL DEFAULT 'NORMAL',
      aiState TEXT NOT NULL DEFAULT 'NORMAL',
      faceExpression TEXT NOT NULL DEFAULT 'happy',
      location TEXT NOT NULL DEFAULT 'Bubble City',
      latitude REAL NOT NULL DEFAULT 37.7749,
      longitude REAL NOT NULL DEFAULT -122.4194,
      lastHeartbeat TEXT NOT NULL,
      lastSeen TEXT NOT NULL,
      registrationDate TEXT NOT NULL,
      simulationOnly INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (ownerUserId) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS device_commands (
      id TEXT PRIMARY KEY,
      deviceId TEXT NOT NULL,
      commandType TEXT NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'QUEUED',
      createdAt TEXT NOT NULL,
      startedAt TEXT,
      completedAt TEXT,
      errorMessage TEXT,
      FOREIGN KEY (deviceId) REFERENCES bbots(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS firmware_releases (
      id TEXT PRIMARY KEY,
      version TEXT UNIQUE NOT NULL,
      releaseName TEXT NOT NULL,
      releaseNotes TEXT NOT NULL,
      checksum TEXT NOT NULL,
      supportedModels TEXT NOT NULL DEFAULT '[]',
      rolloutPercentage INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'DRAFT',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'MEDIUM',
      sourceDeviceId TEXT NOT NULL,
      affectedDeviceCount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      createdAt TEXT NOT NULL,
      resolvedAt TEXT,
      timeline TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      eventType TEXT NOT NULL,
      sourceType TEXT NOT NULL,
      sourceId TEXT NOT NULL,
      actorId TEXT,
      payload TEXT NOT NULL DEFAULT '{}',
      severity TEXT NOT NULL DEFAULT 'INFO',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      result TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS media_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      author TEXT,
      url TEXT
    );

    -- Indexes for high performance
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_bbots_serial ON bbots(serialNumber);
    CREATE INDEX IF NOT EXISTS idx_bbots_owner ON bbots(ownerUserId);
    CREATE INDEX IF NOT EXISTS idx_bbots_state ON bbots(deviceState);
    CREATE INDEX IF NOT EXISTS idx_bbots_last_seen ON bbots(lastSeen);
    CREATE INDEX IF NOT EXISTS idx_bbots_firmware ON bbots(firmwareVersion);
    CREATE INDEX IF NOT EXISTS idx_events_created ON events(createdAt);
    CREATE INDEX IF NOT EXISTS idx_events_type ON events(eventType);
    CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
    CREATE INDEX IF NOT EXISTS idx_friendships_userA ON friendships(userAId);
    CREATE INDEX IF NOT EXISTS idx_friendships_userB ON friendships(userBId);
  `);
}
