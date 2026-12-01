import React, { useState, useEffect } from 'react';
import { ScenarioConfig, ScenarioComparisonResponse, QueueParameters } from '../types/queue';
import { api } from '../services/api';
import { MathSymbol } from '../components/common/MathSymbol';
import { GitCompare, Plus, Trash2, Copy, RotateCcw, Trophy, ArrowUpRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

interface ScenarioLabProps {
  onLoadToWorkspace?: (sc: ScenarioConfig) => void;
  activeParams?: QueueParameters;
}

const DEFAULT_SCENARIOS: ScenarioConfig[] = [
  {
    id: 'sc-a',
    name: 'Scenario A: Baseline (3c)',
    description: 'Morning peak traffic with 3 standard teller counters',
    lambda_rate: 24.0,
    mu_rate: 10.0,
    c_servers: 3,
    cost_per_counter: 30.0
  },
  {
    id: 'sc-b',
    name: 'Scenario B: Added 4th Counter',
    description: 'Adding 1 counter to relieve peak congestion',
    lambda_rate: 24.0,
    mu_rate: 10.0,
    c_servers: 4,
    cost_per_counter: 30.0
  }
];

export const ScenarioLab: React.FC<ScenarioLabProps> = ({ onLoadToWorkspace }) => {
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>(DEFAULT_SCENARIOS);
  const [comparison, setComparison] = useState<ScenarioComparisonResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchComparison = async (currentScenarios: ScenarioConfig[]) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.compareScenarios({ scenarios: currentScenarios });
      setComparison(res);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Comparison failed');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      fetchComparison(scenarios);
    }, 150);
    return () => clearTimeout(t);
  }, [scenarios]);

  const handleUpdateScenario = (index: number, updated: Partial<ScenarioConfig>) => {
    setScenarios((prev) => prev.map((sc, i) => (i === index ? { ...sc, ...updated } : sc)));
  };

  const handleAddScenario = () => {
    if (scenarios.length >= 6) return;
    const newSc: ScenarioConfig = {
      id: `sc-${Date.now()}`,
      name: `Scenario ${String.fromCharCode(65 + scenarios.length)}: Custom`,
      description: 'Custom capacity configuration',
      lambda_rate: 24.0,
      mu_rate: 10.0,
      c_servers: 5,
      cost_per_counter: 30.0
    };
    setScenarios((prev) => [...prev, newSc]);
  };

  const handleDuplicateScenario = (index: number) => {
    if (scenarios.length >= 6) return;
    const src = scenarios[index];
    const copy: ScenarioConfig = {
      ...src,
      id: `sc-${Date.now()}`,
      name: `${src.name} (Copy)`
    };
    setScenarios((prev) => [...prev, copy]);
  };

  const handleRemoveScenario = (index: number) => {
    if (scenarios.length <= 2) return;
    setScenarios((prev) => prev.filter((_, i) => i !== index));
  };

  const handleResetAll = () => {
    setScenarios(DEFAULT_SCENARIOS);
  };

  const chartData =
    comparison?.results.map((r) => ({
      name: r.scenario.name.length > 16 ? r.scenario.name.substring(0, 16) + '…' : r.scenario.name,
      waitTime: r.metrics.is_stable && r.metrics.wq_minutes !== null ? r.metrics.wq_minutes : null,
      utilization: r.metrics.traffic_intensity_percent,
      cost: r.hourly_operating_cost,
      isStable: r.metrics.is_stable
    })) ?? [];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="panel-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Comparative Scenario Lab
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Evaluate independent staffing and demand configurations side-by-side
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleResetAll}
            className="py-2 px-3 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
            title="Reset scenarios to baseline pair"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {scenarios.length < 6 && (
            <button
              onClick={handleAddScenario}
              className="py-2 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Scenario</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="panel-card p-3.5 border-rose-300 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scenarios.map((sc, idx) => (
          <div key={sc.id} className="panel-card p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex-1 min-w-0 space-y-1">
                <input
                  type="text"
                  aria-label="Scenario name"
                  value={sc.name}
                  onChange={(e) => handleUpdateScenario(idx, { name: e.target.value })}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-b focus:border-blue-500"
                />
                <input
                  type="text"
                  aria-label="Scenario description"
                  value={sc.description}
                  onChange={(e) => handleUpdateScenario(idx, { description: e.target.value })}
                  className="w-full bg-transparent text-[11px] text-slate-500 dark:text-slate-400 focus:outline-none focus:border-b focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {scenarios.length < 6 && (
                  <button
                    onClick={() => handleDuplicateScenario(idx)}
                    className="text-slate-400 hover:text-blue-600 p-1 rounded transition-colors"
                    title="Duplicate scenario"
                    aria-label="Duplicate scenario"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
                {scenarios.length > 2 && (
                  <button
                    onClick={() => handleRemoveScenario(idx)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                    title="Delete scenario"
                    aria-label="Delete scenario"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono num-tabular">
              <div>
                <label className="text-slate-500 dark:text-slate-400 text-[11px] font-sans block mb-1">
                  Arrival (<MathSymbol symbol="\lambda" />)
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={sc.lambda_rate}
                  onChange={(e) =>
                    handleUpdateScenario(idx, { lambda_rate: Math.max(0.5, Number(e.target.value) || 0.5) })
                  }
                  className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-500 dark:text-slate-400 text-[11px] font-sans block mb-1">
                  Service (<MathSymbol symbol="\mu" />)
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={sc.mu_rate}
                  onChange={(e) =>
                    handleUpdateScenario(idx, { mu_rate: Math.max(0.5, Number(e.target.value) || 0.5) })
                  }
                  className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-500 dark:text-slate-400 text-[11px] font-sans block mb-1">
                  Counters (c)
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={sc.c_servers}
                  onChange={(e) =>
                    handleUpdateScenario(idx, { c_servers: Math.max(1, Math.round(Number(e.target.value) || 1)) })
                  }
                  className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-500 dark:text-slate-400 text-[11px] font-sans block mb-1">
                  Cost ($/c/hr)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={sc.cost_per_counter}
                  onChange={(e) =>
                    handleUpdateScenario(idx, { cost_per_counter: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>
            </div>

            {onLoadToWorkspace && (
              <button
                onClick={() => onLoadToWorkspace(sc)}
                className="w-full py-1.5 px-3 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-700 dark:text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
              >
                <span>Load into Overview &amp; Analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-blue-500" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Comparison Matrix */}
      {comparison && (
        <div className="panel-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Side-by-Side Performance Matrix
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isLoading ? 'Updating...' : 'Steady-state M/M/c metrics'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono num-tabular">
              <thead className="bg-[#F1F5F9] dark:bg-[#162338] text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 rounded-tl-lg font-sans">Scenario</th>
                  <th className="py-2.5 px-3">Demand (<MathSymbol symbol="\lambda" />)</th>
                  <th className="py-2.5 px-3">Counters</th>
                  <th className="py-2.5 px-3">Capacity</th>
                  <th className="py-2.5 px-3">Util (<MathSymbol symbol="\rho" />)</th>
                  <th className="py-2.5 px-3">Wait (<MathSymbol symbol="W_q" />)</th>
                  <th className="py-2.5 px-3">Queue (<MathSymbol symbol="L_q" />)</th>
                  <th className="py-2.5 px-3">Cost/hr</th>
                  <th className="py-2.5 px-3">Score</th>
                  <th className="py-2.5 px-3 rounded-tr-lg font-sans">Highlights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {comparison.results.map((item) => {
                  const id = item.scenario.id;
                  const isBestWait = id === comparison.best_wait_time_scenario_id && item.metrics.is_stable;
                  const isBestCost = id === comparison.best_cost_scenario_id;
                  const isBestUtil = id === comparison.best_utilization_scenario_id && item.metrics.is_stable;
                  return (
                    <tr key={id} className="hover:bg-slate-50/80 dark:hover:bg-[#162338]/50 transition-colors">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white font-sans">
                        {item.scenario.name}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{item.scenario.lambda_rate}/hr</td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{item.scenario.c_servers}</td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {item.metrics.total_capacity.toFixed(1)}/hr
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            item.metrics.is_stable
                              ? 'text-teal-700 dark:text-teal-300'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.metrics.traffic_intensity_percent.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold">
                        {item.metrics.wq_minutes !== null ? (
                          <span
                            className={
                              item.metrics.wq_minutes > 5
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-teal-700 dark:text-teal-300'
                            }
                          >
                            {item.metrics.wq_minutes.toFixed(2)}m
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">Unstable</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {item.metrics.lq !== null ? item.metrics.lq.toFixed(2) : '∞'}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                        ${item.hourly_operating_cost.toFixed(0)}/hr
                      </td>
                      <td className="py-3 px-3 text-blue-600 dark:text-blue-300 font-semibold">
                        {item.relative_performance_score.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <div className="flex flex-wrap gap-1">
                          {isBestWait && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-medium">
                              Fastest
                            </span>
                          )}
                          {isBestUtil && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium">
                              Balanced Load
                            </span>
                          )}
                          {isBestCost && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                              Lowest Cost
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Visual Bar Comparisons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="panel-card p-5 sm:p-6 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Average Waiting Time (<MathSymbol symbol="W_q" />)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Unstable scenarios have unbounded wait times and are omitted from finite bars
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} unit="m" />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div className="bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 rounded-lg p-2.5 shadow-lg text-xs num-tabular">
                        <div className="font-medium text-slate-900 dark:text-white mb-1">{label}</div>
                        <div className="font-mono text-amber-600 dark:text-amber-400">
                          {row.isStable ? `${Number(row.waitTime).toFixed(2)} min` : 'Unstable (∞)'}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="waitTime" name="Wait Time (min)" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-card p-5 sm:p-6 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Counter Utilization (<MathSymbol symbol="\rho" /> %)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Values ≥ 100% indicate capacity overload
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    return (
                      <div className="bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 rounded-lg p-2.5 shadow-lg text-xs num-tabular">
                        <div className="font-medium text-slate-900 dark:text-white mb-1">{label}</div>
                        <div className="font-mono text-blue-600 dark:text-blue-300">
                          {Number(payload[0].value).toFixed(1)}% utilization
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="utilization" name="Utilization %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Comparative Takeaways */}
      {comparison && comparison.insights.length > 0 && (
        <div className="panel-card p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Comparative Performance Takeaways
          </h3>
          <div className="space-y-2">
            {comparison.insights.map((ins, i) => (
              <div key={i} className="panel-well p-3.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {ins}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
