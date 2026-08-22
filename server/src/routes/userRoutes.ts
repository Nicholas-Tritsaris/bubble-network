import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../database/db.js';
import { generateToken, authenticateToken, AuthenticatedRequest } from '../middleware/auth.js';
import { User, UserPreferences } from '@shared/types.js';
import { AuditService } from '../services/AuditService.js';
import { FriendshipRecommendationService } from '../services/FriendshipRecommendationService.js';
import { DeviceService } from '../services/DeviceService.js';

export const authRouter = express.Router();
export const userRouter = express.Router();
export const friendshipRouter = express.Router();

// --- Auth Routes ---
authRouter.post('/register', async (req, res) => {
  try {
    const { username, displayName, email, password, ageCategory } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Username, email, and password required' } });
    }

    const existing = db.prepare(`SELECT id FROM users WHERE username = ? OR email = ?`).get(username, email);
    if (existing) {
      return res.status(400).json({ error: { code: 'USER_EXISTS', message: 'Username or email already in use' } });
    }

    const id = `usr-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, username, displayName, email, passwordHash, role, avatarUrl, ageCategory, status, createdAt, updatedAt, lastSeenAt)
      VALUES (?, ?, ?, ?, ?, 'USER', ?, ?, 'ACTIVE', ?, ?, ?)
    `).run(id, username, displayName || username, email, passwordHash, `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`, ageCategory || 'Teens', now, now, now);

    db.prepare(`
      INSERT INTO user_preferences (id, userId, interests, favoriteGames, favoriteMusic, favoriteMedia, personalityTraits, preferredActivities, privacySettings, bbotNickname, voicePreference, profileVersion)
      VALUES (?, ?, '[]', '[]', '[]', '[]', '[]', '[]', '{}', ?, 'Friendly', 1)
    `).run(`pref-${id}`, id, `${displayName || username}'s Bot`);

    const user: User = db.prepare(`SELECT id, username, displayName, email, role, avatarUrl, ageCategory, primaryBbotId, status, createdAt, updatedAt, lastSeenAt FROM users WHERE id = ?`).get(id) as User;
    const token = generateToken({ id: user.id, username: user.username, email: user.email, role: user.role });

    AuditService.logAudit(user.email, 'USER_REGISTER', user.id, 'SUCCESS');
    res.status(201).json({ user, token });
  } catch (err: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const rawUser = db.prepare(`SELECT * FROM users WHERE email = ? OR username = ?`).get(email, email) as any;
    if (!rawUser) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } });
    }

    const isValid = await bcrypt.compare(password, rawUser.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } });
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE users SET lastSeenAt = ? WHERE id = ?`).run(now, rawUser.id);

    const { passwordHash, ...user } = rawUser;
    const token = generateToken({ id: user.id, username: user.username, email: user.email, role: user.role });

    AuditService.logAudit(user.email, 'USER_LOGIN', user.id, 'SUCCESS');
    res.json({ user, token });
  } catch (err: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

authRouter.get('/me', authenticateToken, (req: AuthenticatedRequest, res) => {
  const user = db.prepare(`SELECT id, username, displayName, email, role, avatarUrl, ageCategory, primaryBbotId, status, createdAt, updatedAt, lastSeenAt FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user });
});

// --- User Routes ---
userRouter.get('/', authenticateToken, (req, res) => {
  const users = db.prepare(`SELECT id, username, displayName, email, role, avatarUrl, ageCategory, primaryBbotId, status, createdAt, updatedAt, lastSeenAt FROM users LIMIT 100`).all();
  res.json({ users });
});

userRouter.get('/:id', authenticateToken, (req, res) => {
  const user = db.prepare(`SELECT id, username, displayName, email, role, avatarUrl, ageCategory, primaryBbotId, status, createdAt, updatedAt, lastSeenAt FROM users WHERE id = ?`).get(req.params.id);
  if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found' } });

  const rawPref = db.prepare(`SELECT * FROM user_preferences WHERE userId = ?`).get(req.params.id) as any;
  const preferences: UserPreferences = rawPref
    ? {
        ...rawPref,
        interests: JSON.parse(rawPref.interests || '[]'),
        favoriteGames: JSON.parse(rawPref.favoriteGames || '[]'),
        favoriteMusic: JSON.parse(rawPref.favoriteMusic || '[]'),
        favoriteMedia: JSON.parse(rawPref.favoriteMedia || '[]'),
        personalityTraits: JSON.parse(rawPref.personalityTraits || '[]'),
        preferredActivities: JSON.parse(rawPref.preferredActivities || '[]'),
        privacySettings: JSON.parse(rawPref.privacySettings || '{}')
      }
    : ({} as any);

  let primaryBbot = null;
  if ((user as any).primaryBbotId) {
    primaryBbot = DeviceService.getDeviceById((user as any).primaryBbotId);
  }

  res.json({ user, preferences, primaryBbot });
});

userRouter.put('/:id/preferences', authenticateToken, (req: AuthenticatedRequest, res) => {
  if (req.user!.id !== req.params.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Cannot edit another user preferences' } });
  }

  const { interests, favoriteGames, favoriteMusic, favoriteMedia, personalityTraits, preferredActivities, bbotNickname, voicePreference } = req.body;

  const currentPref = db.prepare(`SELECT profileVersion FROM user_preferences WHERE userId = ?`).get(req.params.id) as any;
  const newVersion = (currentPref?.profileVersion || 1) + 1;

  db.prepare(`
    UPDATE user_preferences SET
      interests = ?, favoriteGames = ?, favoriteMusic = ?, favoriteMedia = ?,
      personalityTraits = ?, preferredActivities = ?, bbotNickname = ?, voicePreference = ?, profileVersion = ?
    WHERE userId = ?
  `).run(
    JSON.stringify(interests || []),
    JSON.stringify(favoriteGames || []),
    JSON.stringify(favoriteMusic || []),
    JSON.stringify(favoriteMedia || []),
    JSON.stringify(personalityTraits || []),
    JSON.stringify(preferredActivities || []),
    bbotNickname,
    voicePreference,
    newVersion,
    req.params.id
  );

  AuditService.publishEvent('PROFILE_UPDATED', 'USER', req.params.id, req.user!.id, { profileVersion: newVersion });
  res.json({ success: true, profileVersion: newVersion });
});

// --- Friendship Routes ---
friendshipRouter.get('/recommendations', authenticateToken, (req: AuthenticatedRequest, res) => {
  const recommendations = FriendshipRecommendationService.getRecommendations(req.user!.id, 10);
  res.json({ recommendations });
});

friendshipRouter.post('/request', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { targetUserId } = req.body;
  if (!targetUserId) return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'targetUserId required' } });

  const uA = req.user!.id < targetUserId ? req.user!.id : targetUserId;
  const uB = req.user!.id < targetUserId ? targetUserId : req.user!.id;

  const existing = db.prepare(`SELECT id FROM friendships WHERE userAId = ? AND userBId = ?`).get(uA, uB);
  if (existing) {
    return res.status(400).json({ error: { code: 'FRIENDSHIP_EXISTS', message: 'Friendship request already exists' } });
  }

  const { score } = FriendshipRecommendationService.calculateCompatibility(uA, uB);
  const id = `fr-${Date.now()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO friendships (id, userAId, userBId, status, compatibilityScore, createdAt, updatedAt)
    VALUES (?, ?, ?, 'PENDING', ?, ?, ?)
  `).run(id, uA, uB, score, now, now);

  AuditService.publishEvent('FRIEND_RECOMMENDED', 'USER', targetUserId, req.user!.id, { friendshipId: id, compatibilityScore: score });
  res.status(201).json({ success: true, friendshipId: id, compatibilityScore: score });
});
