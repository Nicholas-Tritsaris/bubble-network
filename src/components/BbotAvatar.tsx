import React from 'react';
import { FaceExpression, SafetyState, DeviceStatus } from '@shared/types';

interface BbotAvatarProps {
  id?: string;
  status?: DeviceStatus;
  battery?: number;
  safetyState?: SafetyState;
  faceExpression?: FaceExpression;
  accent?: string;
  showStatus?: boolean;
  animated?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const BbotAvatar: React.FC<BbotAvatarProps> = ({
  status = 'ACTIVE',
  battery = 100,
  safetyState = 'NORMAL',
  faceExpression = 'happy',
  accent = 'cyan',
  showStatus = true,
  animated = true,
  size = 'md'
}) => {
  const isAnomalous = safetyState === 'ANOMALOUS' || safetyState === 'DISABLED';
  const isOffline = status === 'OFFLINE';

  const sizeClasses = {
    sm: 'w-16 h-20 text-xs',
    md: 'w-24 h-32 text-sm',
    lg: 'w-36 h-48 text-base',
    xl: 'w-52 h-64 text-lg'
  }[size];

  // Face SVG Paths & Expressions
  const renderFace = () => {
    switch (faceExpression) {
      case 'happy':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-cyan-400 dark:stroke-cyan-300 fill-none stroke-[6] stroke-round">
            <circle cx="28" cy="22" r="6" className="fill-cyan-400 dark:fill-cyan-300" />
            <circle cx="72" cy="22" r="6" className="fill-cyan-400 dark:fill-cyan-300" />
            <path d="M 30 42 Q 50 54 70 42" />
          </svg>
        );
      case 'sad':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-cyan-400 fill-none stroke-[6] stroke-round">
            <circle cx="28" cy="25" r="5" className="fill-cyan-400" />
            <circle cx="72" cy="25" r="5" className="fill-cyan-400" />
            <path d="M 32 48 Q 50 36 68 48" />
          </svg>
        );
      case 'confused':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-amber-400 fill-none stroke-[6] stroke-round">
            <ellipse cx="28" cy="20" rx="7" ry="4" className="fill-amber-400" />
            <circle cx="72" cy="20" r="7" className="fill-amber-400" />
            <path d="M 30 44 Q 50 40 70 46" />
          </svg>
        );
      case 'thinking':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-cyan-400 fill-none stroke-[6] stroke-round">
            <circle cx="28" cy="18" r="6" className="fill-cyan-400" />
            <circle cx="72" cy="24" r="6" className="fill-cyan-400" />
            <line x1="32" y1="44" x2="68" y2="44" />
          </svg>
        );
      case 'excited':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-cyan-300 fill-none stroke-[6] stroke-round">
            <path d="M 20 22 Q 28 12 36 22" />
            <path d="M 64 22 Q 72 12 80 22" />
            <path d="M 26 38 Q 50 58 74 38 Z" className="fill-cyan-400/30" />
          </svg>
        );
      case 'warning':
      case 'error':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-rose-500 fill-none stroke-[7] stroke-round">
            <line x1="22" y1="16" x2="34" y2="28" />
            <line x1="34" y1="16" x2="22" y2="28" />
            <line x1="66" y1="16" x2="78" y2="28" />
            <line x1="78" y1="16" x2="66" y2="28" />
            <path d="M 28 46 Q 50 36 72 46" />
          </svg>
        );
      case 'sleeping':
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-slate-400 fill-none stroke-[6] stroke-round">
            <path d="M 20 25 Q 28 32 36 25" />
            <path d="M 64 25 Q 72 32 80 25" />
            <line x1="36" y1="44" x2="64" y2="44" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 100 60" className="w-3/4 h-1/2 stroke-cyan-400 fill-none stroke-[6] stroke-round">
            <circle cx="28" cy="22" r="6" className="fill-cyan-400" />
            <circle cx="72" cy="22" r="6" className="fill-cyan-400" />
            <line x1="32" y1="42" x2="68" y2="42" />
          </svg>
        );
    }
  };

  const bodyBgClass = isAnomalous
    ? 'bg-gradient-to-b from-rose-500 via-rose-600 to-red-800 text-white shadow-red-500/30 ring-4 ring-rose-500/50'
    : isOffline
    ? 'bg-gradient-to-b from-slate-200 to-slate-400 dark:from-slate-700 dark:to-slate-900 opacity-60'
    : 'bg-gradient-to-b from-white via-slate-100 to-cyan-50 dark:from-slate-800 dark:via-slate-900 dark:to-cyan-950 border-2 border-cyan-400/30 shadow-cyan-500/20';

  return (
    <div className={`relative flex flex-col items-center justify-center ${animated ? 'hover:scale-105 transition-transform duration-300' : ''}`}>
      {/* Outer Pill Shape B-Bot Body */}
      <div
        className={`relative ${sizeClasses} rounded-[45%] flex flex-col items-center justify-between p-3 shadow-2xl overflow-hidden backdrop-blur-md ${bodyBgClass}`}
      >
        {/* Glow Header ring */}
        <div className={`w-12 h-1.5 rounded-full ${isAnomalous ? 'bg-rose-300 animate-pulse' : 'bg-cyan-400/60'}`} />

        {/* Digital Face Display Screen */}
        <div className="w-full h-1/2 bg-slate-950/90 rounded-[35%] flex items-center justify-center shadow-inner border border-cyan-500/30 p-1">
          {renderFace()}
        </div>

        {/* Belly Speaker & Battery indicator */}
        <div className="flex flex-col items-center gap-1 w-full px-2">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80" />
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80" />
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80" />
          </div>

          {showStatus && (
            <div className="flex items-center justify-between w-full text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-1">
              <span>{battery}%</span>
              <span className={`w-2 h-2 rounded-full ${isOffline ? 'bg-slate-400' : isAnomalous ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
