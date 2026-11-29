import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BBot, DeviceCommand, NetworkEvent, CommandType } from '@shared/types';
import { BbotAvatar } from '../components/BbotAvatar';
import { useWebSocket } from '../context/WebSocketContext';
import { ArrowLeft, Shield, Battery, Wifi, Cpu, Play, Lock, RefreshCw, Radio } from 'lucide-react';

export const DeviceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [device, setDevice] = useState<BBot | null>(null);
  const [commands, setCommands] = useState<DeviceCommand[]>([]);
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const { lastEvent } = useWebSocket();

  const fetchDeviceDetail = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch(`/api/devices/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDevice(data.device);
        setCommands(data.commands || []);
        setEvents(data.events || []);
      }
    } catch (err) {
      console.error('Failed to fetch device detail:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeviceDetail();
  }, [id]);

  useEffect(() => {
    if (lastEvent) {
      fetchDeviceDetail();
    }
  }, [lastEvent]);

  const handleSendCommand = async (commandType: CommandType, payload: Record<string, unknown> = {}) => {
    try {
      setActionMessage(`Sending command ${commandType}...`);
      const token = localStorage.getItem('bubble_token');
      const res = await fetch(`/api/devices/${id}/commands`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ commandType, payload })
      });

      if (res.ok) {
        const data = await res.json();
        setActionMessage(`Command ${commandType} queued successfully!`);
        fetchDeviceDetail();
      } else {
        setActionMessage(`Failed to send command ${commandType}`);
      }
    } catch {
      setActionMessage(`Error communicating with B-Bot`);
    }
  };

  if (loading || !device) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <Link to="/devices" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Device Registry
      </Link>

      {/* Main Digital Twin Header Card */}
      <div className="bubble-card p-8 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10 flex flex-col md:flex-row items-center gap-8">
        <BbotAvatar
          status={device.deviceState}
          battery={device.batteryPercentage}
          safetyState={device.safetyState}
          faceExpression={device.faceExpression}
          size="xl"
        />

        <div className="flex-1 space-y-4 text-center md:text-left">
          <div>
            <div className="flex items-center justify-center md:justify-start gap-3">
              <h1 className="text-3xl font-black text-slate-900 dark:text-white">{device.name}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${device.safetyState === 'ANOMALOUS' ? 'bg-rose-500 text-white animate-pulse' : 'bg-cyan-500 text-white'}`}>
                {device.safetyState}
              </span>
            </div>
            <p className="font-mono text-cyan-600 dark:text-cyan-400 text-sm mt-1">
              Serial: {device.serialNumber} • Model: {device.modelNumber}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-slate-400 font-semibold">Battery</div>
              <div className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center justify-center md:justify-start gap-1">
                <Battery className="w-4 h-4 text-emerald-500" /> {device.batteryPercentage}%
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-slate-400 font-semibold">Firmware</div>
              <div className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center justify-center md:justify-start gap-1">
                <Shield className="w-4 h-4 text-cyan-500" /> {device.firmwareVersion}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-slate-400 font-semibold">Location</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{device.location}</div>
            </div>

            <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
              <div className="text-slate-400 font-semibold">AI Expression</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100 capitalize">{device.faceExpression}</div>
            </div>
          </div>
        </div>
      </div>

      {actionMessage && (
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-900 dark:text-cyan-200 text-sm font-semibold">
          {actionMessage}
        </div>
      )}

      {/* Domain Device Commands Grid */}
      <div className="bubble-card p-6 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyan-500" /> Administrative Device Control Commands
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button onClick={() => handleSendCommand('PING')} className="bubble-btn-secondary p-4 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 text-cyan-500" />
            <span className="text-xs font-bold">Ping Telemetry</span>
          </button>

          <button onClick={() => handleSendCommand('REQUEST_STATUS')} className="bubble-btn-secondary p-4 flex flex-col items-center gap-2">
            <Radio className="w-5 h-5 text-emerald-500" />
            <span className="text-xs font-bold">Request Status</span>
          </button>

          <button onClick={() => handleSendCommand('ENTER_SAFE_MODE')} className="bubble-btn-secondary p-4 flex flex-col items-center gap-2">
            <Shield className="w-5 h-5 text-amber-500" />
            <span className="text-xs font-bold">Safe Mode</span>
          </button>

          <button onClick={() => handleSendCommand('LOCK_DEVICE')} className="bubble-btn-secondary p-4 flex flex-col items-center gap-2">
            <Lock className="w-5 h-5 text-rose-500" />
            <span className="text-xs font-bold">Lock Device</span>
          </button>
        </div>
      </div>

      {/* Command Queue History */}
      <div className="bubble-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Command Execution Queue</h2>
        {commands.length === 0 ? (
          <p className="text-sm text-slate-400">No recent commands queued.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {commands.map((cmd) => (
              <div key={cmd.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{cmd.commandType}</span>
                  <span className="text-slate-400 ml-2 font-mono">{new Date(cmd.createdAt).toLocaleTimeString()}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold ${cmd.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-cyan-100 text-cyan-800'}`}>
                  {cmd.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
