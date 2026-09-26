import React from 'react';
import {
  Activity,
  ShieldAlert,
  Cpu,
  Award,
  Map,
  BarChart2,
  Grid,
  Radio,
  History,
  Sparkles
} from 'lucide-react';

export default function Header({
  summary,
  avgScore: dynamicAvgScore,
  bottleneck: dynamicBottleneck,
  selectedHour = 0,
  onResetToLive,
  currentView = 'map',
  onSelectView,
  onOpenBenchmarks,
  onToggleAssistant,
  isAssistantOpen = false
}) {
  const avgScore = dynamicAvgScore ?? summary?.city_average_congestion ?? 48;
  const bottleneck = dynamicBottleneck ?? summary?.highest_current_bottleneck;

  const getScoreStyle = (score) => {
    if (score < 35) return 'risk-low';
    if (score < 60) return 'risk-moderate';
    if (score < 80) return 'risk-high';
    return 'risk-critical';
  };

  const isPast = selectedHour < 0;
  const isNow = selectedHour === 0;
  const isFuture = selectedHour > 0;

  const views = [
    { id: 'map',      label: 'Live Flow Map',  icon: Map },
    { id: 'accuracy', label: 'Model Accuracy', icon: BarChart2 },
    { id: 'matrix',   label: 'Hub Matrix',     icon: Grid },
  ];

  return (
    <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 z-30 shrink-0">
      {/* Brand & Temporal Mode Pill */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
          <Activity className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900 tracking-tight">
              Urban Flow
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono">
              CHENNAI · PULSE
            </span>

            {/* Current Temporal Mode Badge */}
            {isNow ? (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                NOWCAST (LIVE)
              </span>
            ) : isPast ? (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold font-mono">
                <History className="w-3 h-3" />
                HINDCAST ({selectedHour}h)
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold font-mono">
                <Sparkles className="w-3 h-3" />
                FORECAST (+{selectedHour}h)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 hidden sm:block font-normal">
            CMRL Metro · Suburban Rail · Past Replay · Real-Time Nowcast · 48h Forecaster
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
        {views.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onSelectView(id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              currentView === id
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Icon className="w-3.5 h-3.5 text-slate-500" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Right Controls */}
      <div className="flex items-center flex-wrap gap-2">
        {/* City Average Pill */}
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${getScoreStyle(avgScore)}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
          <span>Avg: <strong>{avgScore}</strong>/100</span>
          {!isNow && (
            <span className="text-[10px] px-1 py-0.2 rounded bg-black/5 font-mono opacity-80">
              {selectedHour < 0 ? `${selectedHour}h` : `+${selectedHour}h`}
            </span>
          )}
        </div>

        {/* Top Bottleneck */}
        {bottleneck && (
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-lg risk-critical text-xs font-medium transition-all">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[140px]">
              Peak: <strong>{bottleneck.node_name.split('&')[0]}</strong> ({Math.round(bottleneck.congestion_score ?? bottleneck.score ?? 0)})
            </span>
          </div>
        )}

        {/* Snap to Live button if in past/future */}
        {!isNow && onResetToLive && (
          <button
            onClick={onResetToLive}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold transition cursor-pointer shadow-xs"
            title="Snap to Live Real-Time Telemetry"
          >
            <Radio className="w-3 h-3" />
            <span>Snap Live</span>
          </button>
        )}

        {/* R² Badge */}
        <button
          onClick={onOpenBenchmarks}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg btn-secondary text-xs font-medium cursor-pointer"
          title="Quick Model Benchmarks"
        >
          <Award className="w-3.5 h-3.5 text-indigo-600" />
          <span className="font-mono text-slate-700">R² 0.982</span>
        </button>

        {/* PulseAI Toggle */}
        <button
          onClick={onToggleAssistant}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs ${
            isAssistantOpen
              ? 'btn-primary'
              : 'btn-secondary text-slate-700'
          }`}
          title="Toggle PulseAI Assistant"
        >
          <Cpu className="w-3.5 h-3.5 text-indigo-600" />
          <span>Ask PulseAI</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </button>
      </div>
    </header>
  );
}
