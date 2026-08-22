import React, { useEffect, useState } from 'react';
import { NetworkOverview } from '@shared/types';
import { Network, Activity, Cpu, ShieldCheck, Wifi, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NetworkPage: React.FC = () => {
  const [overview, setOverview] = useState<NetworkOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const token = localStorage.getItem('bubble_token');
        const res = await fetch('/api/network/overview', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setOverview(data);
        }
      } catch (err) {
        console.error('Failed to fetch network overview:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  if (loading || !overview) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bubble-card p-6 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Network className="w-8 h-8 text-cyan-500" /> B-Bot Cloud Mesh Architecture
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
            Global distributed node telemetry, cluster health, and mesh topology visualization.
          </p>
        </div>
        <Link to="/network/topology" className="bubble-btn-primary gap-2">
          <Activity className="w-4 h-4" /> Open Interactive Graph
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bubble-card p-6 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase">Mesh Health</div>
          <div className="text-4xl font-black text-emerald-500">{overview.networkHealthPercentage}%</div>
          <p className="text-xs text-slate-500">Node availability & heartbeat consistency</p>
        </div>

        <div className="bubble-card p-6 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase">Average Latency</div>
          <div className="text-4xl font-black text-slate-900 dark:text-white">{overview.averageLatency} ms</div>
          <p className="text-xs text-slate-500">WebSocket mesh heartbeat response</p>
        </div>

        <div className="bubble-card p-6 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase">Active B-Bot Fleet</div>
          <div className="text-4xl font-black text-cyan-500">{overview.onlineDevices} / {overview.totalDevices}</div>
          <p className="text-xs text-slate-500">{overview.offlineDevices} offline nodes</p>
        </div>
      </div>
    </div>
  );
};
