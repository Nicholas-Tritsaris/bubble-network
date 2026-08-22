import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BBot, UserPreferences } from '@shared/types';
import { BbotAvatar } from '../components/BbotAvatar';
import { Link } from 'react-router-dom';
import { Bot, Battery, Shield, Sparkles, Gamepad2, Music, RefreshCw, Settings } from 'lucide-react';

export const MyBotPage: React.FC = () => {
  const { user } = useAuth();
  const [bbot, setBbot] = useState<BBot | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchMyBotData = async () => {
      try {
        const token = localStorage.getItem('bubble_token');
        const res = await fetch(`/api/users/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setBbot(data.primaryBbot || null);
          setPreferences(data.preferences || null);
        }
      } catch (err) {
        console.error('Failed to fetch user companion:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyBotData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Bot className="w-8 h-8 text-cyan-500" /> My B-Bot Companion
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Your personalized Bubble companion, cloud synchronization, and interest profile.
        </p>
      </div>

      {bbot ? (
        <div className="bubble-card p-8 flex flex-col md:flex-row items-center gap-8 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10">
          <BbotAvatar
            status={bbot.deviceState}
            battery={bbot.batteryPercentage}
            safetyState={bbot.safetyState}
            faceExpression={bbot.faceExpression}
            size="xl"
          />

          <div className="space-y-4 text-center md:text-left flex-1">
            <div>
              <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-widest">
                {preferences?.bbotNickname || bbot.name}
              </div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white mt-0.5">{bbot.name}</h2>
              <div className="text-xs font-mono text-slate-400">{bbot.serialNumber}</div>
            </div>

            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <span className="px-3 py-1.5 rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5">
                <Battery className="w-4 h-4 text-emerald-500" /> Battery: {bbot.batteryPercentage}%
              </span>

              <span className="px-3 py-1.5 rounded-2xl bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 font-bold text-xs flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan-500" /> Safety: {bbot.safetyState}
              </span>
            </div>

            <div className="pt-2">
              <Link to="/friends" className="bubble-btn-primary gap-2 text-sm">
                <Sparkles className="w-4 h-4" /> Find Matching Friends →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="bubble-card p-12 text-center text-slate-500">
          <Bot className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <div className="font-bold text-lg">No B-Bot Paired</div>
          <p className="text-sm mt-1">Visit your settings or register a device to pair a companion.</p>
        </div>
      )}

      {/* Sync State & User Preferences */}
      <div className="bubble-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Cloud Profile Sync (v{preferences?.profileVersion || 1})</h2>
          <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Synchronized with B-Bot
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50 space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-500" /> Interests Profile
            </div>
            <div className="flex flex-wrap gap-2">
              {(preferences?.interests || ['Gaming', 'Music', 'Minecraft']).map((interest, i) => (
                <span key={i} className="px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 font-semibold text-xs">
                  {interest}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50 space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-blue-500" /> Favorite Games
            </div>
            <div className="flex flex-wrap gap-2">
              {(preferences?.favoriteGames || ['Bubble Match', 'Bubble Run']).map((game, i) => (
                <span key={i} className="px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-800 dark:text-blue-300 font-semibold text-xs">
                  {game}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
