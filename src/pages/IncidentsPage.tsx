import React, { useEffect, useState } from 'react';
import { Incident } from '@shared/types';
import { AlertTriangle, ShieldCheck, CheckCircle2, Clock, Cpu } from 'lucide-react';

export const IncidentsPage: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/incidents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIncidents(data.incidents || []);
      }
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const handleResolve = async (id: string) => {
    try {
      const token = localStorage.getItem('bubble_token');
      await fetch(`/api/incidents/${id}/resolve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchIncidents();
    } catch (err) {
      console.error('Failed to resolve incident:', err);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="w-8 h-8 text-rose-500" /> Incident Management Center
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Automated safety alerts, Ron anomaly tracking, and network safeguard recovery controls.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : incidents.length === 0 ? (
        <div className="bubble-card p-12 text-center text-slate-500">
          <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
          <div className="font-bold text-lg">No Active Incidents Detected</div>
          <p className="text-sm mt-1">All B-Bot mesh safety safeguards operating within normal bounds.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {incidents.map((inc) => (
            <div
              key={inc.id}
              className={`bubble-card p-6 border-l-8 ${
                inc.severity === 'CRITICAL' ? 'border-l-rose-500' : 'border-l-amber-500'
              } flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-black ${inc.severity === 'CRITICAL' ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-500 text-white'}`}>
                    {inc.severity} SEVERITY
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{inc.title}</h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${inc.status === 'ACTIVE' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800'}`}>
                    {inc.status}
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">{inc.description}</p>

                <div className="flex items-center gap-6 text-xs text-slate-400 font-mono pt-2">
                  <span className="flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5 text-cyan-500" /> Source: {inc.sourceDeviceId}
                  </span>
                  <span>Affected: {inc.affectedDeviceCount} B-Bots</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {new Date(inc.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {inc.status === 'ACTIVE' && (
                <button onClick={() => handleResolve(inc.id)} className="bubble-btn-primary bg-emerald-500 hover:bg-emerald-400 gap-2 shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> Resolve & Restore Safeguards
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
