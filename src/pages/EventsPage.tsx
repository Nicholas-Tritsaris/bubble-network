import React, { useEffect, useState } from 'react';
import { NetworkEvent, AuditLog } from '@shared/types';
import { Radio, Shield, Clock, Activity } from 'lucide-react';

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const token = localStorage.getItem('bubble_token');
        const res = await fetch('/api/events', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setEvents(data.events || []);
          setAuditLogs(data.auditLogs || []);
        }
      } catch (err) {
        console.error('Failed to fetch events:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Radio className="w-8 h-8 text-cyan-500" /> Event Stream & Administrative Audit Log
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Central immutable audit repository recording infrastructure changes, safety updates, and device events.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Network Events Stream */}
        <div className="bubble-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-500" /> Network Event Stream
          </h2>
          {loading ? (
            <div className="h-32 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {events.map((evt) => (
                <div key={evt.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{evt.eventType}</span>
                    <span className="text-slate-400 font-mono">{new Date(evt.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Source: {evt.sourceType} ({evt.sourceId})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audit Log Stream */}
        <div className="bubble-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-500" /> Administrative Audit Trail
          </h2>
          {loading ? (
            <div className="h-32 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-600 dark:text-cyan-400">{log.action}</span>
                    <span className="text-emerald-500 font-bold">{log.result}</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Actor: <span className="font-semibold">{log.actor}</span> → Target: <span className="font-semibold">{log.target}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">{new Date(log.timestamp).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
