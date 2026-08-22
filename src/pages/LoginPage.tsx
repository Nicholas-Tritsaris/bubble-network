import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bot, LogIn, UserPlus } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister
        ? { email, username, displayName: displayName || username, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (res.ok) {
        login(data.user, data.token);
        navigate('/dashboard');
      } else {
        setError(data.error?.message || 'Authentication failed');
      }
    } catch {
      setError('Failed to connect to authentication server');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Bubble2026!');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'Bubble2026!' })
      });
      const data = await res.json();
      if (res.ok) {
        login(data.user, data.token);
        navigate('/dashboard');
      }
    } catch {
      setError('Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-900 text-white font-sans relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute w-[500px] h-[500px] bg-cyan-500/20 rounded-full blur-3xl -top-20 -left-20 pointer-events-none animate-pulse" />
      <div className="absolute w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-3xl -bottom-20 -right-20 pointer-events-none animate-pulse" />

      <div className="w-full max-w-md bubble-card p-8 bg-slate-900/90 border-slate-800 shadow-2xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center mx-auto text-white shadow-xl shadow-cyan-500/30">
            <Bot className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-black tracking-wider text-cyan-400 uppercase">BUBBLE NETWORK</h1>
          <p className="text-xs text-slate-400 font-medium">B-Bot Companion Cloud Platform & Admin Command Center</p>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full mt-1 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 outline-none focus:ring-2 focus:ring-cyan-500 text-sm font-medium"
                  placeholder="e.g. barney"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full mt-1 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 outline-none focus:ring-2 focus:ring-cyan-500 text-sm font-medium"
                  placeholder="e.g. Barney Pudowski"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold text-slate-400 uppercase">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 outline-none focus:ring-2 focus:ring-cyan-500 text-sm font-medium"
              placeholder="e.g. admin@bubble.local"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 uppercase">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 outline-none focus:ring-2 focus:ring-cyan-500 text-sm font-medium"
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={loading} className="w-full bubble-btn-primary py-3.5 text-sm gap-2">
            {isRegister ? (
              <>
                <UserPlus className="w-4 h-4" /> Create Bubble Account
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Sign In to Bubble
              </>
            )}
          </button>
        </form>

        <div className="pt-2 text-center text-xs">
          <button onClick={() => setIsRegister(!isRegister)} className="text-cyan-400 font-bold hover:underline">
            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
          </button>
        </div>

        {/* Demo Seeded Accounts Quick Sign-In */}
        <div className="pt-4 border-t border-slate-800 space-y-2">
          <div className="text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">Quick Demo Credentials</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button onClick={() => handleDemoLogin('admin@bubble.local')} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold truncate">
              Admin Demo
            </button>
            <button onClick={() => handleDemoLogin('operator@bubble.local')} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold truncate">
              Operator Demo
            </button>
            <button onClick={() => handleDemoLogin('support@bubble.local')} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold truncate">
              Support Demo
            </button>
            <button onClick={() => handleDemoLogin('demo@bubble.local')} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold truncate">
              Barney (Ron) Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
