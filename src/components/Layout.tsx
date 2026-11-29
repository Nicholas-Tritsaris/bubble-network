import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import {
  LayoutDashboard,
  Cpu,
  Users,
  Share2,
  Network,
  DownloadCloud,
  AlertTriangle,
  Radio,
  Sliders,
  LogOut,
  Moon,
  Sun,
  Bot
} from 'lucide-react';

export const Layout: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const { isConnected } = useWebSocket();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = React.useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const navItems = [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { label: 'B-Bots', path: '/devices', icon: Cpu },
    { label: 'Users', path: '/users', icon: Users },
    { label: 'Social Graph', path: '/friends', icon: Share2 },
    { label: 'Network', path: '/network', icon: Network },
    { label: 'Firmware', path: '/firmware', icon: DownloadCloud },
    { label: 'Incidents', path: '/incidents', icon: AlertTriangle },
    { label: 'Events', path: '/events', icon: Radio },
    { label: 'Simulation', path: '/simulation', icon: Sliders }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      {/* Top Bubble Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-black tracking-wider text-cyan-600 dark:text-cyan-400">BUBBLE</span>
              <span className="text-xs font-semibold px-2 py-0.5 ml-2 rounded-full bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">CLOUD</span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 ml-6 text-xs font-semibold">
            <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-slate-500 dark:text-slate-400">{isConnected ? 'LIVE CLOUD LINK' : 'DISCONNECTED'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleDarkMode}
            className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {user ? (
            <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800/80 rounded-2xl px-3 py-1.5 border border-slate-200/60 dark:border-slate-700/60">
              <img src={user.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`} alt={user.username} className="w-8 h-8 rounded-full bg-cyan-500/20" />
              <div className="text-xs text-left">
                <div className="font-bold text-slate-800 dark:text-slate-100">{user.displayName}</div>
                <div className="text-cyan-600 dark:text-cyan-400 font-medium">{user.role}</div>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button onClick={() => navigate('/login')} className="bubble-btn-primary text-sm">
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-64 bg-white/60 dark:bg-slate-900/60 border-r border-slate-200/80 dark:border-slate-800/80 p-4 flex flex-col justify-between shrink-0 hidden lg:flex">
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 ${
                      isActive
                        ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-cyan-600 dark:hover:text-cyan-400'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-900 dark:text-cyan-200">
            <div className="font-bold mb-1">Bubble Companion</div>
            <p className="text-slate-500 dark:text-slate-400 mb-2">Manage personalized matching & safeguards.</p>
            <NavLink to="/my-bot" className="inline-block font-semibold text-cyan-600 dark:text-cyan-400 hover:underline">
              Open User Companion →
            </NavLink>
          </div>
        </aside>

        {/* Content View */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
