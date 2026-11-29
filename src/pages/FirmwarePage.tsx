import React, { useEffect, useState } from 'react';
import { FirmwareRelease } from '@shared/types';
import { DownloadCloud, Play, Pause, RotateCcw, Plus, CheckCircle } from 'lucide-react';

export const FirmwarePage: React.FC = () => {
  const [releases, setReleases] = useState<FirmwareRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [newVersion, setNewVersion] = useState('');
  const [newName, setNewName] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const fetchReleases = async () => {
    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/firmware', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setReleases(data.releases || []);
      }
    } catch (err) {
      console.error('Failed to fetch firmware:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReleases();
  }, []);

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersion || !newName) return;

    try {
      const token = localStorage.getItem('bubble_token');
      const res = await fetch('/api/firmware', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          version: newVersion,
          releaseName: newName,
          releaseNotes: newNotes,
          supportedModels: ['BB-2021', 'BB-2026', 'R0NB1NT5CAT5CO']
        })
      });

      if (res.ok) {
        setNewVersion('');
        setNewName('');
        setNewNotes('');
        fetchReleases();
      }
    } catch (err) {
      console.error('Failed to create firmware:', err);
    }
  };

  const handleStartRollout = async (id: string) => {
    try {
      const token = localStorage.getItem('bubble_token');
      await fetch(`/api/firmware/${id}/rollout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ percentage: 50 })
      });
      fetchReleases();
    } catch (err) {
      console.error('Rollout failed:', err);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <DownloadCloud className="w-8 h-8 text-cyan-500" /> B-Bot Firmware & OS Release Center
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
          Staged rollout engine, version management, and automated fleet OTA synchronization.
        </p>
      </div>

      {/* Create New Firmware Release Card */}
      <form onSubmit={handleCreateRelease} className="bubble-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Plus className="w-5 h-5 text-cyan-500" /> Stage New Firmware Release
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Version (e.g. v11.0.0)"
            value={newVersion}
            onChange={(e) => setNewVersion(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 outline-none font-medium"
            required
          />
          <input
            type="text"
            placeholder="Release Name (e.g. Horizon v11)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 outline-none font-medium"
            required
          />
        </div>
        <textarea
          placeholder="Release Notes..."
          value={newNotes}
          onChange={(e) => setNewNotes(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 outline-none font-medium text-sm h-20"
        />
        <button type="submit" className="bubble-btn-primary gap-2">
          <Plus className="w-4 h-4" /> Publish Firmware Release
        </button>
      </form>

      {/* Firmware Releases List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          {releases.map((fw) => (
            <div key={fw.id} className="bubble-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">{fw.version}</span>
                  <span className="font-semibold text-cyan-600 dark:text-cyan-400 text-sm">{fw.releaseName}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${fw.status === 'ROLLOUT' ? 'bg-emerald-100 text-emerald-800 animate-pulse' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                    {fw.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{fw.releaseNotes}</p>
                <div className="text-[11px] font-mono text-slate-400">Checksum: {fw.checksum}</div>
              </div>

              <div className="flex flex-col items-end gap-2 w-full sm:w-auto">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Rollout Progress: {fw.rolloutPercentage}%
                </div>
                <div className="w-48 h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-500 rounded-full transition-all duration-500" style={{ width: `${fw.rolloutPercentage}%` }} />
                </div>
                {fw.status !== 'ROLLOUT' && (
                  <button onClick={() => handleStartRollout(fw.id)} className="bubble-btn-primary text-xs gap-1.5 mt-2">
                    <Play className="w-3.5 h-3.5" /> Deploy Staged Rollout
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
