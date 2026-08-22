import React, { useEffect, useState } from 'react';
import { FriendshipRecommendation } from '@shared/types';
import { Share2, Sparkles, UserPlus, CheckCircle, HeartHandshake } from 'lucide-react';

export const FriendsPage: React.FC = () => {
  const [recommendations, setRecommendations] = useState<FriendshipRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestedId, setRequestedId] = useState<string | null>(null);

  const fetchRecommendations = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/friends/recommendations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
      }
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const handleAddFriend = async (targetUserId: string) => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/friends/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUserId })
      });
      if (res.ok) {
        setRequestedId(targetUserId);
      }
    } catch (err) {
      console.error('Failed to add friend:', err);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bubble-card p-6 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Share2 className="w-8 h-8 text-cyan-500" /> Bubble Friendship & Matching Engine
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
            Algorithmic companion matching evaluating shared interests, music, games, and social graph proximity.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : recommendations.length === 0 ? (
        <div className="bubble-card p-12 text-center text-slate-500">
          <HeartHandshake className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <div className="font-bold text-lg">No friendship recommendations found</div>
          <p className="text-sm mt-1">Add more interests or check back later!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recommendations.map((rec) => {
            const isRequested = requestedId === rec.user.id;
            return (
              <div key={rec.user.id} className="bubble-card p-6 flex flex-col justify-between gap-6 hover:scale-[1.01] transition-transform">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={rec.user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${rec.user.username}`}
                        alt={rec.user.username}
                        className="w-14 h-14 rounded-2xl bg-cyan-500/10 p-1 border border-cyan-500/20"
                      />
                      <div>
                        <div className="font-extrabold text-lg text-slate-900 dark:text-white">{rec.user.displayName}</div>
                        <div className="text-xs font-mono text-slate-400">@{rec.user.username}</div>
                      </div>
                    </div>

                    <div className="px-3 py-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-xs font-black shadow-md shadow-cyan-500/20 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> {rec.compatibilityScore}% Match
                    </div>
                  </div>

                  {/* Compatibility Explanation Breakdown */}
                  <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 text-xs">
                    <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">Algorithmic Explanation:</div>
                    {rec.breakdown.reasons.map((reason, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                        <span className="text-cyan-500 font-bold">•</span>
                        <span>{reason}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  disabled={isRequested}
                  onClick={() => handleAddFriend(rec.user.id)}
                  className={`w-full ${isRequested ? 'bubble-btn-secondary text-emerald-600 dark:text-emerald-400' : 'bubble-btn-primary'} gap-2`}
                >
                  {isRequested ? (
                    <>
                      <CheckCircle className="w-4 h-4" /> Request Sent
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" /> Connect Friend
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
