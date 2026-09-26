import React, { useEffect, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Clock, CloudSun, CloudRain, Radio, History, Sparkles } from 'lucide-react';

export default function ForecastSlider({
  selectedHour = 0, // hourOffset: -24 to +48
  onChangeHour,
  minHour = -24,
  maxHour = 48,
  samplePoint = null
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1); // 1x, 2x, 4x

  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        onChangeHour((prev) => (prev >= maxHour ? minHour : prev + 1));
      }, 1000 / speed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, speed, minHour, maxHour, onChangeHour]);

  const formatTimeLabel = () => {
    if (!samplePoint?.timestamp) {
      if (selectedHour === 0) return 'Live Real-Time Telemetry (Nowcast)';
      if (selectedHour < 0) return `Historical Replay (${selectedHour}h)`;
      return `Forward Forecast (+${selectedHour}h)`;
    }

    const d = new Date(samplePoint.timestamp);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

    if (selectedHour === 0) {
      return `LIVE · ${dayName} · ${timeStr}`;
    }
    if (selectedHour < 0) {
      return `HINDCAST · ${dayName} · ${timeStr} (${selectedHour}h)`;
    }
    return `FORECAST · ${dayName} · ${timeStr} (+${selectedHour}h)`;
  };

  const weatherCond = samplePoint?.weather_condition || 'Clear';
  const tempC = samplePoint?.temp_c ?? 30;

  // Calculate percentage along the -24 to +48 continuum (72 hour total range)
  const totalSpan = maxHour - minHour; // 48 - (-24) = 72
  const progressPercent = ((selectedHour - minHour) / totalSpan) * 100;
  const nowPercent = ((0 - minHour) / totalSpan) * 100; // ~33.3%

  const isPast = selectedHour < 0;
  const isNow = selectedHour === 0;
  const isFuture = selectedHour > 0;

  return (
    <div className="bg-white border-t border-slate-200 px-4 lg:px-6 py-3 z-20 shadow-xs">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3.5">

        {/* Left: Playback & Quick Snap to Live */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onChangeHour((prev) => Math.max(minHour, prev - 1))}
            className="p-2 rounded-lg btn-secondary text-slate-600 hover:text-slate-900 cursor-pointer"
            title="Previous Hour"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs ${
              isPlaying
                ? 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100'
                : 'btn-primary'
            }`}
            title={isPlaying ? 'Pause Simulation' : 'Play Continuous Timeline'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
          </button>

          <button
            onClick={() => onChangeHour((prev) => Math.min(maxHour, prev + 1))}
            className="p-2 rounded-lg btn-secondary text-slate-600 hover:text-slate-900 cursor-pointer"
            title="Next Hour"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 4 : 1))}
            className="px-2 py-1 rounded-lg btn-secondary text-slate-700 text-xs font-mono font-semibold cursor-pointer"
            title="Playback Speed"
          >
            {speed}×
          </button>

          {/* Quick-Snap to Live Nowcast */}
          <button
            onClick={() => {
              setIsPlaying(false);
              onChangeHour(0);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border ${
              isNow
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs ring-2 ring-emerald-500/20'
                : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
            }`}
            title="Snap directly to Live Nowcast (0h)"
          >
            <span className={`w-2 h-2 rounded-full bg-emerald-500 ${isNow ? 'animate-ping' : ''}`} />
            <span>LIVE NOW</span>
          </button>
        </div>

        {/* Center: Continuous Tri-Temporal Scrubber */}
        <div className="flex-1 w-full flex flex-col gap-1.5 px-1 lg:px-3">
          <div className="flex items-center justify-between text-xs font-mono">
            {/* Mode Tag */}
            <div className="flex items-center gap-2">
              {isPast && (
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold flex items-center gap-1 font-mono">
                  <History className="w-3 h-3" />
                  HINDCAST REPLAY ({selectedHour}h)
                </span>
              )}
              {isNow && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 font-mono">
                  <Radio className="w-3 h-3" />
                  NOWCAST · LIVE SENSOR FUSION
                </span>
              )}
              {isFuture && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold flex items-center gap-1 font-mono">
                  <Sparkles className="w-3 h-3" />
                  FORECAST HORIZON (+{selectedHour}h)
                </span>
              )}

              <span className="text-slate-800 font-semibold text-xs flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                {formatTimeLabel()}
              </span>
            </div>

            <span className="text-slate-400 text-[11px]">
              {selectedHour < 0 ? `${selectedHour}h past` : selectedHour === 0 ? 'Live (t=0)' : `+${selectedHour}h forward`}
            </span>
          </div>

          {/* Tri-zone Range Slider with Live Anchor */}
          <div className="relative flex items-center my-0.5">
            {/* Background Track Zones */}
            <div className="absolute inset-0 h-2 rounded-full overflow-hidden flex bg-slate-200 pointer-events-none">
              {/* Hindcasting zone (-24 to 0) */}
              <div className="h-full bg-amber-100/80 border-r border-slate-300" style={{ width: `${nowPercent}%` }} />
              {/* Forecasting zone (0 to +48) */}
              <div className="h-full bg-indigo-50/80" style={{ width: `${100 - nowPercent}%` }} />
            </div>

            {/* Active Fill Bar from Anchor (0h) or Start */}
            <div
              className={`absolute top-1/2 -translate-y-1/2 h-2 rounded-full pointer-events-none z-10 transition-all ${
                isPast ? 'bg-amber-500' : isNow ? 'bg-emerald-500' : 'bg-indigo-600'
              }`}
              style={
                isPast
                  ? { left: `${progressPercent}%`, width: `${nowPercent - progressPercent}%` }
                  : { left: `${nowPercent}%`, width: `${progressPercent - nowPercent}%` }
              }
            />

            {/* Fixed LIVE Marker Tick at 0h */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-1.5 h-3.5 bg-emerald-600 rounded-xs z-15 pointer-events-none -ml-0.75"
              style={{ left: `${nowPercent}%` }}
              title="Live 0h Anchor"
            />

            <input
              id="tri-temporal-slider"
              aria-label="Past, Present, and Future Temporal Scrubber"
              type="range"
              min={minHour}
              max={maxHour}
              value={selectedHour}
              onChange={(e) => {
                setIsPlaying(false);
                onChangeHour(Number(e.target.value));
              }}
              className="w-full h-2 rounded-full appearance-none cursor-pointer relative z-20 opacity-0"
            />

            {/* Custom Visual Thumb */}
            <div
              className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-md pointer-events-none z-25 -ml-2 transition-transform ${
                isPast ? 'bg-amber-500 ring-2 ring-amber-400/40' : isNow ? 'bg-emerald-500 ring-3 ring-emerald-400/50 scale-110' : 'bg-indigo-600 ring-2 ring-indigo-400/40'
              }`}
              style={{ left: `${progressPercent}%` }}
            />
          </div>

          {/* Temporal Zone Labels */}
          <div className="flex justify-between text-[10px] text-slate-400 font-mono select-none pt-0.5">
            <span className="text-amber-700 font-semibold">-24h (Hindcast)</span>
            <span className="text-amber-600">-12h</span>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              0h LIVE (Nowcast)
            </span>
            <span className="text-indigo-600">+24h</span>
            <span className="text-indigo-700 font-semibold">+48h (Forecast)</span>
          </div>
        </div>

        {/* Right: Weather & Telemetry Snapshot */}
        <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs shrink-0">
          {weatherCond.toLowerCase().includes('rain') ? (
            <CloudRain className="w-4 h-4 text-blue-500 shrink-0" />
          ) : (
            <CloudSun className="w-4 h-4 text-amber-500 shrink-0" />
          )}
          <div>
            <div className="font-semibold text-slate-800">{tempC}°C &nbsp;·&nbsp; {weatherCond}</div>
            <div className="text-[10px] text-slate-400 font-mono tracking-wide">
              {isPast ? 'RECORDED WEATHER' : isNow ? 'LIVE SENSOR FEED' : 'FORECAST METEOROLOGY'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
