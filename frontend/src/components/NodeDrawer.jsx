import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  TrendingUp,
  Brain,
  History,
  Zap,
  Train,
  CloudSun,
  ShieldAlert,
  CheckCircle2,
  Navigation,
  Radio,
  AlertTriangle,
  Activity,
  Cpu
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { fetchHistory } from '../api';

export default function NodeDrawer({
  node,
  timelineList = [],
  forecastList = [],
  selectedHour = 0,
  onClose
}) {
  const isPast = selectedHour < 0;
  const isNow = selectedHour === 0;
  const isFuture = selectedHour > 0;

  // Default initial active tab depending on current temporal mode
  const [activeTab, setActiveTab] = useState(isPast ? 'audit' : isNow ? 'telemetry' : 'shap');
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Sync active tab if mode shifts significantly
  useEffect(() => {
    if (isPast && activeTab === 'telemetry') setActiveTab('audit');
    if (isNow && activeTab === 'audit') setActiveTab('telemetry');
    if (isFuture && activeTab === 'audit') setActiveTab('shap');
  }, [selectedHour]);

  // Current point for the active scrubber hour
  const currentPoint =
    timelineList.find((p) => p.hour_offset === selectedHour) ||
    (selectedHour > 0 ? forecastList.find((f) => f.horizon_hour === selectedHour) : null) ||
    timelineList.find((p) => p.hour_offset === 0) ||
    {};

  const currentScore = Math.round(currentPoint.congestion_score ?? currentPoint.predicted_congestion ?? (node.current_status?.congestion_score ?? 50));
  const currentRisk = currentPoint.risk_level ?? (node.current_status?.risk_level ?? 'MODERATE');
  const actualScore = currentPoint.actual_congestion != null ? Math.round(currentPoint.actual_congestion) : currentScore;
  const predictedScore = currentPoint.predicted_congestion != null ? Math.round(currentPoint.predicted_congestion) : currentScore;
  const errorDelta = currentPoint.error_delta ?? 0;

  // Fetch 7-day history when node changes
  const loadHistory = useCallback(async (nodeId, signal) => {
    try {
      const data = await fetchHistory(nodeId, 168);
      if (!signal.aborted) {
        setHistoryData(data || []);
        setLoadingHistory(false);
      }
    } catch (err) {
      if (!signal.aborted) {
        console.error('Failed to load history:', err);
        setLoadingHistory(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!node?.id) return;
    const controller = new AbortController();
    loadHistory(node.id, controller.signal);
    return () => controller.abort();
  }, [node?.id, loadHistory]);

  if (!node) return null;

  // Prepare SHAP chart data for forecast/nowcast
  const positiveFactors = (currentPoint.top_positive_factors || []).map((f) => ({
    name: f.feature_name,
    impact: f.impact,
    type: 'positive',
    value: f.feature_value
  }));

  const negativeFactors = (currentPoint.top_negative_factors || []).map((f) => ({
    name: f.feature_name,
    impact: f.impact,
    type: 'negative',
    value: f.feature_value
  }));

  const combinedShapData = [...positiveFactors, ...negativeFactors].sort(
    (a, b) => Math.abs(b.impact) - Math.abs(a.impact)
  );

  // Prepare full -24h to +48h continuous trajectory chart data
  const trajectoryChartData = (timelineList.length > 0 ? timelineList : forecastList.map((f) => ({
    hour_offset: f.horizon_hour,
    timestamp: f.forecast_timestamp,
    congestion_score: f.predicted_congestion,
    risk_level: f.risk_level,
    scheduled_trips: f.scheduled_trips,
    temp_c: f.temp_c
  }))).map((pt) => {
    const d = new Date(pt.timestamp);
    const offset = pt.hour_offset ?? pt.horizon_hour ?? 0;
    return {
      offset,
      timeLabel: offset === 0 ? 'Live (Now)' : `${offset > 0 ? '+' : ''}${offset}h (${d.getHours()}:00)`,
      score: Math.round(pt.congestion_score ?? pt.predicted_congestion ?? 50),
      actual: pt.actual_congestion != null ? Math.round(pt.actual_congestion) : null,
      predicted: pt.predicted_congestion != null ? Math.round(pt.predicted_congestion) : null,
      risk: pt.risk_level,
      trips: pt.scheduled_trips,
      temp: pt.temp_c
    };
  });

  // Prepare 7-day history chart data
  const historyChartData = historyData.map((h, idx) => {
    const d = new Date(h.timestamp);
    return {
      index: idx,
      dateLabel: `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${d.getHours()}:00`,
      score: h.congestion_score,
      footTraffic: h.foot_traffic,
      ridership: h.ridership_volume
    };
  });

  const getRiskBadge = (score) => {
    if (score < 35) return 'risk-low';
    if (score < 60) return 'risk-moderate';
    if (score < 80) return 'risk-high';
    return 'risk-critical';
  };

  const getMitigationStrategies = () => {
    if (currentScore >= 80) {
      return [
        { title: 'Emergency CMRL Metro & EMU Surge Dispatch', desc: 'Deploy 4 additional auxiliary CMRL Metro train runs & suburban EMU rakes to clear platform crowd density.', level: 'Critical' },
        { title: 'Pedestrian Skywalk & Road Diversion', desc: 'Activate MTC traffic police diversion at feeder junctions and open full pedestrian skywalk capacity.', level: 'Critical' },
        { title: 'Terminal Gate & Concourse Marshalling', desc: 'Stagger turnstile automatic fare collection intake to maintain safe platform capacity limits.', level: 'High' }
      ];
    }
    if (currentScore >= 60) {
      return [
        { title: 'Dynamic MTC Feeder Frequency Adjustment', desc: 'Shorten MTC feeder bus headway from 15 mins to 8 mins to absorb incoming weekend beach/shopping surge.', level: 'High' },
        { title: 'Auto-Rickshaw & Cab Staging Regulation', desc: 'Regulate designated outer perimeter pickup zones to prevent arterial road blockages.', level: 'Moderate' },
        { title: 'Real-time Flow Advisory', desc: 'Broadcast live crowd density advisory to Chennai Transit & CMRL mobile passenger apps.', level: 'Informational' }
      ];
    }
    return [
      { title: 'Standard Transit Operation', desc: 'Current pedestrian and transit volume is well within nominal capacity baseline. No intervention needed.', level: 'Optimal' },
      { title: 'Continuous Sensor Telemetry Active', desc: 'All turnstiles, MTC GPS feeds, and CMRL passenger sensors operating with normal latency.', level: 'Optimal' }
    ];
  };

  return (
    <aside className="fixed top-0 right-0 h-full w-full sm:w-[500px] lg:w-[540px] bg-white border-l border-slate-200 z-30 shadow-2xl flex flex-col transition-all duration-300 overflow-hidden animate-slide-right">
      {/* Header */}
      <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              {node.category.replace(/_/g, ' ')}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${getRiskBadge(currentScore)}`}>
              {currentRisk} ({currentScore}/100)
            </span>
            {isPast ? (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-mono">
                HINDCAST ({selectedHour}h)
              </span>
            ) : isNow ? (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                NOWCAST LIVE
              </span>
            ) : (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                FORECAST (+{selectedHour}h)
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-slate-900 leading-snug">
            {node.name}
          </h2>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
            {node.description}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg btn-secondary text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics Row at Selected Temporal Point */}
      <div className="grid grid-cols-3 gap-2 p-4 border-b border-slate-100 bg-slate-50 text-xs">
        <div className="bg-white rounded-lg p-2.5 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-1.5 text-slate-500 mb-1">
            <Zap className="w-3.5 h-3.5 text-indigo-600" />
            <span className="font-mono uppercase tracking-wide text-[10px]">
              {isPast ? 'Recorded Flow' : isNow ? 'Live Congestion' : 'Forecast Flow'}
            </span>
          </div>
          <div className="text-base font-bold text-slate-900">{currentScore} <span className="text-xs font-normal text-slate-400">/ 100</span></div>
          <div className="text-[10px] text-slate-400 font-mono">
            {isNow ? 't = 0 (Live)' : selectedHour < 0 ? `${selectedHour}h Recorded` : `+${selectedHour}h Projected`}
          </div>
        </div>

        <div className="bg-white rounded-lg p-2.5 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-1.5 text-slate-500 mb-1">
            <Train className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-mono uppercase tracking-wide text-[10px]">Transit Dispatch</span>
          </div>
          <div className="text-base font-bold text-slate-900">{currentPoint.scheduled_trips ?? 16} <span className="text-xs font-normal text-slate-400">trips/h</span></div>
          <div className="text-[10px] text-slate-400 font-mono">CMRL / EMU / MTC</div>
        </div>

        <div className="bg-white rounded-lg p-2.5 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-1.5 text-slate-500 mb-1">
            <CloudSun className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-mono uppercase tracking-wide text-[10px]">Weather</span>
          </div>
          <div className="text-base font-bold text-slate-900">{currentPoint.temp_c ?? 30}°C</div>
          <div className="text-[10px] text-slate-400 font-mono truncate">{currentPoint.weather_condition ?? 'Sunny & Warm'}</div>
        </div>
      </div>

      {/* Mode-Aware Navigation Tabs */}
      <div className="flex border-b border-slate-200 px-4 overflow-x-auto no-scrollbar text-xs">
        {isPast ? (
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'audit'
                ? 'border-amber-600 text-amber-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Model Audit & Anomaly</span>
          </button>
        ) : isNow ? (
          <button
            onClick={() => setActiveTab('telemetry')}
            className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'telemetry'
                ? 'border-emerald-600 text-emerald-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Live Sensor Telemetry</span>
          </button>
        ) : (
          <button
            onClick={() => setActiveTab('shap')}
            className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'shap'
                ? 'border-indigo-600 text-indigo-600 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>SHAP Explainability</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('trajectory')}
          className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'trajectory'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>72h Trajectory Curve</span>
        </button>

        <button
          onClick={() => setActiveTab('mitigation')}
          className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'mitigation'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Mitigation</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-1.5 py-3 px-3 font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'history'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>7-Day History</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* TAB 1A: HINDCAST MODEL AUDIT & ANOMALY DETECTION */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-4 border border-amber-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <History className="w-4 h-4 text-amber-600" />
                  Historical Audit & Model Residuals
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                  {selectedHour}h Offset
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Backtesting evaluation comparing recorded physical ground-truth against XGBoost model backcasts.
              </p>

              {/* Ground truth vs predicted scorecard */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Actual Observed</span>
                  <strong className="text-slate-900 text-sm">{actualScore} / 100</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Model Backcast</span>
                  <strong className="text-indigo-600 text-sm">{predictedScore} / 100</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Residual (&Delta;)</span>
                  <strong className={`text-sm font-bold ${Math.abs(errorDelta) >= 4 ? 'text-orange-600' : 'text-emerald-600'}`}>
                    {errorDelta > 0 ? '+' : ''}{errorDelta} pts
                  </strong>
                </div>
              </div>

              {/* Anomaly Detection Banner */}
              {currentPoint.is_anomaly ? (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Historical Anomaly Event Detected</span>
                  </div>
                  <p className="text-xs text-rose-600">
                    {currentPoint.anomaly_reason || 'Unscheduled foot-traffic surge exceeding 2-sigma variance threshold.'}
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Model trajectory accurately bounded within expected confidence interval (MAE: {Math.abs(errorDelta)} pts).</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1B: NOWCAST LIVE SENSOR TELEMETRY */}
        {activeTab === 'telemetry' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-4 border border-emerald-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                  Real-Time Sensor Diagnostics & Telemetry
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  LIVE (t = 0)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Corridor Flow Speed</span>
                  <div className="text-base font-bold text-slate-900 font-mono">
                    {currentPoint.avg_speed_kmh ?? 42} km/h
                    <span className="text-[10px] font-normal text-slate-400 ml-1">/ {currentPoint.free_flow_speed_kmh ?? 50} limit</span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {currentScore < 35 ? 'Smooth / Free Flow' : currentScore < 60 ? 'Moderate Traffic Flow' : 'Heavy Rush Delay'}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Live Delay Factor</span>
                  <div className="text-base font-bold text-emerald-600 font-mono">
                    {currentPoint.delay_factor ? `${currentPoint.delay_factor}×` : '1.05×'}
                  </div>
                  <p className="text-[10px] text-slate-500">vs Normal Free-Flow Time</p>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Current Foot Traffic Rate:</span>
                  <strong className="text-slate-900 font-mono font-semibold">{(currentPoint.foot_traffic ?? 4500).toLocaleString()} visitors/h</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CMRL / Suburban Frequency:</span>
                  <strong className="text-slate-900 font-mono font-semibold">{currentPoint.scheduled_trips ?? 18} trips/h</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Real-Time Weather:</span>
                  <strong className="text-slate-900 font-mono font-semibold">{currentPoint.temp_c ?? 35}&deg;C &bull; {currentPoint.weather_condition ?? 'Partly Cloudy'}</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Nominal Capacity Baseline:</span>
                  <strong className="text-slate-900 font-mono font-semibold">{node.capacity_baseline.toLocaleString()} max</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1C: SHAP EXPLAINABILITY */}
        {activeTab === 'shap' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <Brain className="w-4 h-4 text-indigo-600" />
                  TreeSHAP Feature Attribution
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                  Base: <strong>{currentPoint.shap_base_value ?? 53.4}</strong>
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Feature contribution towards predicted congestion of <strong className="text-slate-900 font-semibold">{currentScore} / 100</strong>. Warm red bars add bottleneck risk; green bars relieve pressure.
              </p>

              {/* Bi-Directional Diverging Feature Rows */}
              <div className="space-y-2 pt-1">
                {combinedShapData.map((item, idx) => {
                  const maxAbs = Math.max(...combinedShapData.map((d) => Math.abs(d.impact)), 1);
                  const barWidthPercent = Math.min(100, (Math.abs(item.impact) / maxAbs) * 100);
                  const isPositive = item.impact > 0;

                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-800 font-medium truncate max-w-[280px]">
                          {item.name}
                        </span>
                        <span
                          className={`font-mono font-bold text-xs px-1.5 py-0.2 rounded ${
                            isPositive
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isPositive ? `+${item.impact}` : item.impact} pts
                        </span>
                      </div>

                      <div className="relative w-full h-2 bg-slate-200 rounded-full flex items-center overflow-hidden">
                        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400 z-10"></div>
                        {!isPositive && (
                          <div className="w-1/2 flex justify-end h-full">
                            <div className="h-full bg-emerald-500 rounded-l-full" style={{ width: `${barWidthPercent}%` }}></div>
                          </div>
                        )}
                        {isPositive && (
                          <div className="w-1/2 ml-auto flex justify-start h-full">
                            <div className="h-full bg-rose-500 rounded-r-full" style={{ width: `${barWidthPercent}%` }}></div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CONTINUOUS 72-HOUR TRAJECTORY CURVE (-24h to +48h) */}
        {activeTab === 'trajectory' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  Continuous 72-Hour Flow Trajectory
                </h3>
                <span className="text-[10px] font-mono text-indigo-600">
                  {selectedHour === 0 ? 'Live Anchor Selected' : `${selectedHour > 0 ? '+' : ''}${selectedHour}h Selected`}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Spans <span className="text-amber-700 font-semibold">-24h Hindcast</span> &rarr; <span className="text-emerald-700 font-semibold">0h Nowcast (Live)</span> &rarr; <span className="text-indigo-700 font-semibold">+48h Forecast</span>.
              </p>

              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trajectoryChartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="trajGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="offset" stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10 }} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" width={34} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip
                      content={({ payload }) => {
                        if (!payload || !payload.length) return null;
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-2.5 rounded-lg text-xs shadow-lg border border-slate-200 space-y-1">
                            <p className="font-bold text-slate-900 font-mono">{data.timeLabel}</p>
                            <p className="text-indigo-600 font-bold font-mono">Congestion: {data.score}/100 ({data.risk})</p>
                            {data.actual != null && <p className="text-slate-600">Actual Ground Truth: {data.actual}</p>}
                            {data.predicted != null && <p className="text-slate-600">Model Prediction: {data.predicted}</p>}
                            <p className="text-slate-500">Transit: {data.trips} trips/h</p>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine y={35} stroke="#d97706" strokeDasharray="3 3" />
                    <ReferenceLine y={60} stroke="#ea580c" strokeDasharray="3 3" />
                    <ReferenceLine y={80} stroke="#dc2626" strokeDasharray="3 3" />
                    <ReferenceLine x={0} stroke="#059669" strokeWidth={2} label={{ value: 'LIVE', fill: '#059669', fontSize: 10 }} />
                    <ReferenceLine x={selectedHour} stroke="#4f46e5" strokeWidth={2} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#trajGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MITIGATION & ACTION PLAN */}
        {activeTab === 'mitigation' && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-indigo-600" />
                Crowd Mitigation & Operations Plan
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Automated recommendations generated for transit dispatchers and city crowd managers based on congestion score ({currentScore}/100).
              </p>

              <div className="space-y-2.5">
                {getMitigationStrategies().map((item, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 text-xs flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        {item.title}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                        item.level === 'Critical' ? 'bg-rose-100 text-rose-700' :
                        item.level === 'High' ? 'bg-orange-100 text-orange-700' :
                        item.level === 'Moderate' ? 'bg-amber-100 text-amber-700' :
                        'bg-emerald-100 text-emerald-700'
                      }`}>
                        {item.level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 pl-5">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: 7-DAY HISTORICAL TREND */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                168-Hour Historical Foot-Traffic & Ridership
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Baseline weekly cycles (weekday commuter flow vs weekend tourist concentration).
              </p>

              {loadingHistory ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  Loading historical records...
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={historyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="dateLabel" interval={24} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 9 }} />
                      <YAxis stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip
                        content={({ payload }) => {
                          if (!payload || !payload.length) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="bg-white p-2.5 rounded-lg text-xs shadow-lg border border-slate-200">
                              <p className="font-bold text-slate-900">{data.dateLabel}</p>
                              <p className="text-indigo-600 font-semibold">Congestion: {data.score}/100</p>
                              <p className="text-slate-600">Foot Traffic: {data.footTraffic}</p>
                              <p className="text-slate-600">Ridership: {data.ridership}</p>
                            </div>
                          );
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        dot={false}
                        name="Congestion"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
