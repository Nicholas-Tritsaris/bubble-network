import React, { useEffect, useState } from 'react';
import { BBot, DeviceStatus } from '@shared/types';
import { BbotAvatar } from '../components/BbotAvatar';
import { Link } from 'react-router-dom';
import { Search, Filter, RefreshCw, Cpu, Plus } from 'lucide-react';

export const DevicesPage: React.FC = () => {
  const [devices, setDevices] = useState<BBot[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchDevices = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('bubble_token');
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const res = await fetch(`/api/devices?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDevices(data.devices || []);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch devices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchDevices();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">B-Bot Device Registry</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
            Registered devices connected to Bubble Cloud ({total} total)
          </p>
        </div>
        <button onClick={fetchDevices} className="bubble-btn-secondary gap-2 self-start sm:self-auto">
          <RefreshCw className="w-4 h-4" /> Refresh Fleet
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bubble-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Device ID, Serial Number, or Location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border-none outline-none focus:ring-2 focus:ring-cyan-500 font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400"
          />
        </form>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-5 h-5 text-slate-400 hidden sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full md:w-48 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="IDLE">IDLE</option>
            <option value="OFFLINE">OFFLINE</option>
            <option value="UPDATING">UPDATING</option>
            <option value="ERROR">ERROR</option>
            <option value="LOCKED">LOCKED</option>
          </select>
        </div>
      </div>

      {/* Devices Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : devices.length === 0 ? (
        <div className="bubble-card p-12 text-center text-slate-500 dark:text-slate-400">
          <Cpu className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <div className="font-bold text-lg">No B-Bot devices found</div>
          <p className="text-sm mt-1">Try adjusting search or status filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {devices.map((device) => (
            <Link
              key={device.id}
              to={`/devices/${device.id}`}
              className="bubble-card p-6 flex flex-col items-center gap-4 hover:scale-[1.02] transition-transform duration-200"
            >
              <BbotAvatar
                status={device.deviceState}
                battery={device.batteryPercentage}
                safetyState={device.safetyState}
                faceExpression={device.faceExpression}
                size="md"
              />
              <div className="text-center w-full space-y-1">
                <div className="font-extrabold text-lg text-slate-900 dark:text-white truncate">{device.name}</div>
                <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">{device.serialNumber}</div>
                <div className="text-xs text-slate-400 font-medium truncate">{device.location}</div>
              </div>

              <div className="w-full pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
                <span className={`px-2.5 py-1 rounded-full ${device.connectivityState === 'ONLINE' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {device.connectivityState}
                </span>
                <span className="text-slate-400 font-mono">{device.firmwareVersion}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {total > 12 && (
        <div className="flex items-center justify-between bubble-card p-4">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="bubble-btn-secondary text-sm disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            Page {page} of {Math.ceil(total / 12)}
          </span>
          <button
            disabled={page >= Math.ceil(total / 12)}
            onClick={() => setPage(page + 1)}
            className="bubble-btn-secondary text-sm disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};
