import React, { useEffect, useState } from 'react';
import { NetworkOverview, BBot } from '@shared/types';
import { BbotAvatar } from '../components/BbotAvatar';
import { useWebSocket } from '../context/WebSocketContext';
import { Link } from 'react-router-dom';
import { Cpu, Wifi, Battery, AlertTriangle, ShieldCheck, Play, Radio, Activity } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<NetworkOverview | null>(null);
  const [recentDevices, setRecentDevices] = useState<BBot[]>([]);
  const [loading, setLoading] = useState(true);
  const { lastEvent } = useWebSocket();

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const headers = { Authorization: `Bearer ${token}` };

      const [resOverview, resDevices] = await Promise.all([
        fetch('/api/network/overview', { headers }),
        fetch('/api/devices?limit=8', { headers })
      ]);

      if (resOverview.ok) {
        const data = await resOverview.json();
        setOverview(data);
      }
      if (resDevices.ok) {
        const data = await resDevices.json();
        setRecentDevices(data.devices || []);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (lastEvent) {
      fetchData();
    }
  }, [lastEvent]);

  if (loading || !overview) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bubble-card p-6 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Bubble Network Command Center</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
            Real-time monitoring, AI safety status, and automated companion mesh optimization.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/simulation" className="bubble-btn-primary gap-2">
            <Play className="w-4 h-4" /> Simulation Controls
          </Link>
          <Link to="/network/topology" className="bubble-btn-secondary gap-2">
            <Activity className="w-4 h-4" /> Topology Map
          </Link>
        </div>
      </div>

      {/* Network Health Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bubble-card p-6 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total B-Bots</div>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{overview.totalDevices.toLocaleString()}</div>
            <div className="text-xs font-semibold text-emerald-500 mt-2 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {overview.onlineDevices.toLocaleString()} Online
            </div>
          </div>
          <div className="w-14 h-14 rounded-3xl bg-cyan-500/10 flex items-center justify-center text-cyan-500">
            <Cpu className="w-7 h-7" />
          </div>
        </div>

        <div className="bubble-card p-6 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Network Health</div>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{overview.networkHealthPercentage}%</div>
            <div className="text-xs font-semibold text-slate-500 mt-2">Avg Latency {overview.averageLatency} ms</div>
          </div>
          <div className="w-14 h-14 rounded-3xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <Wifi className="w-7 h-7" />
          </div>
        </div>

        <div className="bubble-card p-6 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Incidents</div>
            <div className={`text-3xl font-black mt-1 ${overview.activeIncidents > 0 ? 'text-rose-500 animate-pulse' : 'text-slate-900 dark:text-white'}`}>
              {overview.activeIncidents}
            </div>
            <div className="text-xs font-semibold text-rose-500 mt-2">{overview.anomalousDevices} Anomalous Devices</div>
          </div>
          <div className={`w-14 h-14 rounded-3xl flex items-center justify-center ${overview.activeIncidents > 0 ? 'bg-rose-500/20 text-rose-500' : 'bg-slate-100 text-slate-400'}`}>
            <AlertTriangle className="w-7 h-7" />
          </div>
        </div>

        <div className="bubble-card p-6 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Firmware Release</div>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{overview.currentFirmwareVersion}</div>
            <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-2">{overview.updatingDevices} devices updating</div>
          </div>
          <div className="w-14 h-14 rounded-3xl bg-blue-500/10 flex items-center justify-center text-blue-500">
            <ShieldCheck className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Main Live Fleet Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bubble-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-cyan-500" /> Active B-Bot Fleet Status
              </h2>
              <Link to="/devices" className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline">
                View All {overview.totalDevices} Devices →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {recentDevices.map((device) => (
                <Link
                  key={device.id}
                  to={`/devices/${device.id}`}
                  className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-800/50 hover:bg-cyan-50 dark:hover:bg-cyan-950/30 border border-slate-200/60 dark:border-slate-700/60 flex flex-col items-center gap-3 transition-all duration-200 hover:scale-105"
                >
                  <BbotAvatar
                    status={device.deviceState}
                    battery={device.batteryPercentage}
                    safetyState={device.safetyState}
                    faceExpression={device.faceExpression}
                    size="sm"
                  />
                  <div className="text-center w-full">
                    <div className="font-bold text-sm truncate text-slate-800 dark:text-slate-100">{device.name}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">{device.serialNumber}</div>
                    <div className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${device.safetyState === 'ANOMALOUS' ? 'bg-rose-500 text-white animate-pulse' : 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300'}`}>
                      {device.safetyState}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Action Center Widget */}
        <div className="space-y-6">
          <div className="bubble-card p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Quick Infrastructure Actions</h3>

            <div className="space-y-3">
              <Link to="/simulation" className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-cyan-500/10 border border-slate-200/60 dark:border-slate-700/60 transition-colors">
                <div>
                  <div className="font-bold text-sm text-slate-800 dark:text-slate-100">Ron Anomaly Simulator</div>
                  <div className="text-xs text-slate-400">Test safety safeguard propagation</div>
                </div>
                <Play className="w-5 h-5 text-cyan-500" />
              </Link>

              <Link to="/firmware" className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-cyan-500/10 border border-slate-200/60 dark:border-slate-700/60 transition-colors">
                <div>
                  <div className="font-bold text-sm text-slate-800 dark:text-slate-100">Firmware Center</div>
                  <div className="text-xs text-slate-400">Deploy staged OS releases</div>
                </div>
                <ShieldCheck className="w-5 h-5 text-cyan-500" />
              </Link>

              <Link to="/network/topology" className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-cyan-500/10 border border-slate-200/60 dark:border-slate-700/60 transition-colors">
                <div>
                  <div className="font-bold text-sm text-slate-800 dark:text-slate-100">Network Map</div>
                  <div className="text-xs text-slate-400">Interactive digital twin topology</div>
                </div>
                <Activity className="w-5 h-5 text-cyan-500" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
