import React, { useEffect, useState } from 'react';
import { Activity, Server, Cpu, ShieldAlert } from 'lucide-react';

interface TopologyData {
  nodes: Array<{ id: string; label: string; type: string }>;
  edges: Array<{ source: string; target: string; label: string }>;
}

export const TopologyPage: React.FC = () => {
  const [data, setData] = useState<TopologyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopology = async () => {
      try {
        const token = localStorage.getItem('bubble_token');
        const res = await fetch('/api/network/topology', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to fetch topology:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTopology();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Activity className="w-8 h-8 text-cyan-500" /> Interactive Network Topology Map
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Real-time mesh graph illustrating central cloud controllers, services, and B-Bot edge companion nodes.
        </p>
      </div>

      <div className="bubble-card p-8 bg-slate-900 text-white min-h-[500px] flex flex-col items-center justify-center relative overflow-hidden">
        {/* Core Central Cloud Hub */}
        <div className="w-48 h-48 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex flex-col items-center justify-center border-4 border-cyan-400 shadow-2xl shadow-cyan-500/50 z-10 animate-pulse">
          <Server className="w-12 h-12 text-white" />
          <span className="font-black text-sm mt-2 tracking-widest">BUBBLE CLOUD</span>
          <span className="text-[10px] text-cyan-200">CENTRAL HUB</span>
        </div>

        {/* Orbiting Satellite Node Clusters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mt-12 w-full z-10 max-w-4xl">
          {data.nodes.filter(n => n.id !== 'cloud').slice(0, 12).map((node) => {
            const isAnomalous = node.type === 'ANOMALOUS_BOT';
            return (
              <div
                key={node.id}
                className={`p-4 rounded-3xl border text-center transition-all ${
                  isAnomalous
                    ? 'bg-rose-900/80 border-rose-500 text-rose-200 animate-bounce'
                    : 'bg-slate-800/80 border-cyan-500/30 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                {isAnomalous ? <ShieldAlert className="w-6 h-6 mx-auto mb-1 text-rose-400" /> : <Cpu className="w-6 h-6 mx-auto mb-1 text-cyan-400" />}
                <div className="font-extrabold text-xs truncate">{node.label}</div>
                <div className="text-[10px] opacity-75 font-mono">{node.type}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
