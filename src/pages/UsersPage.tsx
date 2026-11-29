import React, { useEffect, useState } from 'react';
import { User } from '@shared/types';
import { Link } from 'react-router-dom';
import { Users, Search, Bot } from 'lucide-react';

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem('bubble_token');
        const res = await fetch('/api/users', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users || []);
        }
      } catch (err) {
        console.error('Failed to fetch users:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Bubble Accounts & Users</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Registered Bubble ecosystem users, B-Bot companion pairing, and social identities.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {users.map((user) => (
            <div key={user.id} className="bubble-card p-6 flex items-center gap-4">
              <img
                src={user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
                alt={user.username}
                className="w-16 h-16 rounded-3xl bg-cyan-500/10 p-1 border border-cyan-500/20"
              />
              <div className="flex-1 overflow-hidden">
                <div className="font-extrabold text-lg text-slate-900 dark:text-white truncate">{user.displayName}</div>
                <div className="text-xs text-slate-400 font-mono">@{user.username}</div>
                <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-1 flex items-center gap-1">
                  <Bot className="w-3.5 h-3.5" /> {user.primaryBbotId ? 'Paired B-Bot' : 'Unpaired'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
