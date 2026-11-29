import { db } from '../database/db.js';
import { User, UserPreferences, FriendshipRecommendation } from '@shared/types.js';

export class FriendshipRecommendationService {
  static calculateCompatibility(userAId: string, userBId: string) {
    const userA = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userAId) as User | undefined;
    const userB = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userBId) as User | undefined;
    if (!userA || !userB) return { score: 0, breakdown: { sharedInterests: [], sharedGames: [], sharedMusic: [], mutualFriendsCount: 0, reasons: [] } };

    const prefA = db.prepare(`SELECT * FROM user_preferences WHERE userId = ?`).get(userAId) as any;
    const prefB = db.prepare(`SELECT * FROM user_preferences WHERE userId = ?`).get(userBId) as any;

    const interestsA: string[] = prefA ? JSON.parse(prefA.interests || '[]') : [];
    const interestsB: string[] = prefB ? JSON.parse(prefB.interests || '[]') : [];

    const gamesA: string[] = prefA ? JSON.parse(prefA.favoriteGames || '[]') : [];
    const gamesB: string[] = prefB ? JSON.parse(prefB.favoriteGames || '[]') : [];

    const musicA: string[] = prefA ? JSON.parse(prefA.favoriteMusic || '[]') : [];
    const musicB: string[] = prefB ? JSON.parse(prefB.favoriteMusic || '[]') : [];

    const sharedInterests = interestsA.filter((i) => interestsB.includes(i));
    const sharedGames = gamesA.filter((g) => gamesB.includes(g));
    const sharedMusic = musicA.filter((m) => musicB.includes(m));

    // Calculate mutual friends
    const friendsA = db.prepare(`
      SELECT CASE WHEN userAId = ? THEN userBId ELSE userAId END as friendId
      FROM friendships WHERE (userAId = ? OR userBId = ?) AND status = 'ACCEPTED'
    `).all(userAId, userAId, userAId) as { friendId: string }[];

    const friendsB = db.prepare(`
      SELECT CASE WHEN userAId = ? THEN userBId ELSE userAId END as friendId
      FROM friendships WHERE (userAId = ? OR userBId = ?) AND status = 'ACCEPTED'
    `).all(userBId, userBId, userBId) as { friendId: string }[];

    const setA = new Set(friendsA.map((f) => f.friendId));
    const mutualFriendsCount = friendsB.filter((f) => setA.has(f.friendId)).length;

    // Scoring Model:
    // sharedInterests: 0 - 40
    // sharedGames: 0 - 20
    // sharedMusic: 0 - 20
    // mutualFriends: 0 - 20
    const scoreInterests = Math.min(40, sharedInterests.length * 20);
    const scoreGames = Math.min(20, sharedGames.length * 10);
    const scoreMusic = Math.min(20, sharedMusic.length * 10);
    const scoreMutual = Math.min(20, mutualFriendsCount * 10);

    let rawScore = scoreInterests + scoreGames + scoreMusic + scoreMutual;
    if (rawScore === 0) rawScore = 50; // default base match score

    const compatibilityScore = Math.min(99, Math.max(45, rawScore));

    const reasons: string[] = [];
    if (sharedInterests.length > 0) reasons.push(`Both users enjoy ${sharedInterests.join(', ')}.`);
    if (sharedGames.length > 0) reasons.push(`Shared interest in games: ${sharedGames.join(', ')}.`);
    if (sharedMusic.length > 0) reasons.push(`Both listen to ${sharedMusic.join(', ')} music.`);
    if (mutualFriendsCount > 0) reasons.push(`${mutualFriendsCount} mutual friend${mutualFriendsCount > 1 ? 's' : ''}.`);
    if (reasons.length === 0) reasons.push('High social graph proximity.');

    return {
      score: compatibilityScore,
      breakdown: {
        sharedInterests,
        sharedGames,
        sharedMusic,
        mutualFriendsCount,
        reasons
      }
    };
  }

  static getRecommendations(userId: string, limit = 10): FriendshipRecommendation[] {
    const candidateUsers = db.prepare(`
      SELECT u.* FROM users u
      WHERE u.id != ? AND u.id NOT IN (
        SELECT CASE WHEN userAId = ? THEN userBId ELSE userAId END
        FROM friendships WHERE userAId = ? OR userBId = ?
      )
      LIMIT 30
    `).all(userId, userId, userId, userId) as User[];

    const recommendations: FriendshipRecommendation[] = [];

    for (const candidate of candidateUsers) {
      const { score, breakdown } = this.calculateCompatibility(userId, candidate.id);
      recommendations.push({
        user: candidate,
        compatibilityScore: score,
        breakdown
      });
    }

    return recommendations.sort((a, b) => b.compatibilityScore - a.compatibilityScore).slice(0, limit);
  }
}
