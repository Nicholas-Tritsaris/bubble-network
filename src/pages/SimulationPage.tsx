import React, { useState } from 'react';
import { Sliders, Play, Square, FastForward, Plus, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';

export const SimulationPage: React.FC = () => {
  const [isRunning, setIsRunning] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [fleetCount, setFleetCount] = useState(25);
  const [message, setMessage] = useState<string | null>(null);

  const handleStartStop = async () => {
    try {
      const endpoint = isRunning ? '/api/simulation/stop' : '/api/simulation/start';
      const token = localStorage.getItem('bubble_token');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setIsRunning(!isRunning);
        setMessage(`Simulation ${isRunning ? 'stopped' : 'started'}`);
      }
    } catch {
      setMessage('Failed to toggle simulation state');
    }
  };

  const handleSpeed = async (multiplier: number) => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/simulation/speed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ multiplier })
      });
      if (res.ok) {
        setSpeedMultiplier(multiplier);
        setMessage(`Simulation speed set to ${multiplier}x`);
      }
    } catch {
      setMessage('Failed to set simulation speed');
    }
  };

  const handleCreateFleet = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/simulation/fleet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ count: fleetCount })
      });
      if (res.ok) {
        const data = await res.json();
        setMessage(`Successfully added ${data.added} B-Bots to the fleet!`);
      }
    } catch {
      setMessage('Failed to generate fleet');
    }
  };

  const handleTriggerRon = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/simulation/ron', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ affectedDeviceCount: 20 })
      });
      if (res.ok) {
        setMessage('RON ANOMALY TRIGGERED: Simulated software propagation active!');
      }
    } catch {
      setMessage('Failed to trigger anomaly');
    }
  };

  const handleRecoverRon = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/simulation/recover', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessage(`Safeguards restored across ${data.recoveredCount} anomalous devices!`);
      }
    } catch {
      setMessage('Failed to recover anomaly');
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-8 h-8 text-cyan-500" /> B-Bot Cloud Simulation Engine Controls
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Interactive network simulation workbench, fleet generation, and Ron Anomaly testing environment.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-900 dark:text-cyan-200 text-sm font-semibold">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Simulation Execution Controls */}
        <div className="bubble-card p-6 space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Engine Operations</h2>

          <div className="flex items-center gap-4">
            <button
              onClick={handleStartStop}
              className={`bubble-btn flex-1 py-4 text-white text-base font-extrabold ${
                isRunning ? 'bg-rose-500 hover:bg-rose-400 shadow-rose-500/20' : 'bg-emerald-500 hover:bg-emerald-400 shadow-emerald-500/20'
              }`}
            >
              {isRunning ? (
                <>
                  <Square className="w-5 h-5 mr-2" /> Stop Simulation Loop
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" /> Start Simulation Loop
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-400 uppercase">Simulation Speed Multiplier</div>
            <div className="flex items-center gap-2">
              {[0.5, 1, 2, 5, 10].map((m) => (
                <button
                  key={m}
                  onClick={() => handleSpeed(m)}
                  className={`flex-1 py-2 rounded-2xl font-bold text-xs transition-colors ${
                    speedMultiplier === m
                      ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/30'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Fleet Generator */}
        <div className="bubble-card p-6 space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Fleet Generator</h2>

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-400 uppercase">B-Bot Batch Quantity</label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="1"
                max="500"
                value={fleetCount}
                onChange={(e) => setFleetCount(Number(e.target.value))}
                className="w-32 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 font-extrabold outline-none text-slate-800 dark:text-slate-100"
              />
              <button onClick={handleCreateFleet} className="bubble-btn-primary flex-1 gap-2">
                <Plus className="w-4 h-4" /> Instantiate B-Bot Fleet
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ron Anomaly Interactive Workbench */}
      <div className="bubble-card p-8 border-2 border-rose-500/30 bg-gradient-to-r from-rose-500/5 via-red-500/5 to-amber-500/5 space-y-6">
        <div>
          <h2 className="text-2xl font-black text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-7 h-7" /> Ron Anomaly Software Simulation Environment
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Simulates an exceptional unit state without safety safeguards and observes propagation across connected mesh nodes.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <button onClick={handleTriggerRon} className="bubble-btn-primary bg-rose-600 hover:bg-rose-500 shadow-rose-600/20 py-4 text-base gap-2 flex-1">
            <AlertTriangle className="w-5 h-5" /> Trigger Ron Anomaly
          </button>

          <button onClick={handleRecoverRon} className="bubble-btn-secondary bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 py-4 text-base gap-2 flex-1">
            <ShieldCheck className="w-5 h-5 text-emerald-500" /> Restore All Safeguards
          </button>
        </div>
      </div>
    </div>
  );
};
