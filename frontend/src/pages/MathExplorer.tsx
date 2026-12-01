import React, { useState, useEffect, useMemo } from 'react';
import {
  LinearAlgebraAllocationRequest,
  LinearAlgebraAllocationResponse,
  QueueParameters,
  QueueMetrics
} from '../types/queue';
import { api } from '../services/api';
import { calculateLocalMMC } from '../utils/math';
import { MathSymbol } from '../components/common/MathSymbol';
import { BookOpen, Sigma, Info, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

interface MathExplorerProps {
  params: QueueParameters;
  metrics: QueueMetrics;
}

const DEFAULT_LA_REQUEST: LinearAlgebraAllocationRequest = {
  department_names: ['General Triage', 'Complex Cases', 'Express Services'],
  counter_type_names: ['Standard Officer', 'Senior Specialist', 'Express Kiosk'],
  capacity_matrix: [
    [8.0, 5.0, 15.0],
    [2.0, 7.0, 0.0],
    [12.0, 10.0, 25.0]
  ],
  demand_vector: [45.0, 18.0, 60.0],
  cost_per_counter_vector: [30.0, 60.0, 15.0],
  max_counters_per_type: [10, 8, 12]
};

export const MathExplorer: React.FC<MathExplorerProps> = ({ params, metrics }) => {
  const [activeTab, setActiveTab] = useState<'linear_algebra' | 'probability'>('linear_algebra');
  const [laRequest, setLaRequest] = useState<LinearAlgebraAllocationRequest>(DEFAULT_LA_REQUEST);
  const [laResponse, setLaResponse] = useState<LinearAlgebraAllocationResponse | null>(null);
  const [laError, setLaError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setLaError(null);
        const res = await api.solveLinearAlgebra(laRequest);
        setLaResponse(res);
      } catch (err) {
        setLaError((err as Error).message || 'Unable to solve linear allocation system');
      }
    }, 180);
    return () => clearTimeout(t);
  }, [laRequest]);

  const handleMatrixCellChange = (rowIndex: number, colIndex: number, val: number) => {
    setLaRequest((prev) => ({
      ...prev,
      capacity_matrix: prev.capacity_matrix.map((row, r) =>
        row.map((cell, c) => (r === rowIndex && c === colIndex ? Math.max(0, val) : cell))
      )
    }));
  };

  const handleDemandChange = (rowIndex: number, val: number) => {
    setLaRequest((prev) => ({
      ...prev,
      demand_vector: prev.demand_vector.map((d, i) => (i === rowIndex ? Math.max(0, val) : d))
    }));
  };

  const handleCostChange = (colIndex: number, val: number) => {
    setLaRequest((prev) => ({
      ...prev,
      cost_per_counter_vector: prev.cost_per_counter_vector.map((c, j) => (j === colIndex ? Math.max(0, val) : c))
    }));
  };

  const handleMaxCounterChange = (colIndex: number, val: number) => {
    setLaRequest((prev) => ({
      ...prev,
      max_counters_per_type: (prev.max_counters_per_type ?? [10, 8, 12]).map((u, j) =>
        j === colIndex ? Math.max(0, Math.round(val)) : u
      )
    }));
  };

  // Non-linear congestion knee curve: Wq(rho) for fixed mu and c_servers
  const kneeCurveData = useMemo(() => {
    const pts = [];
    for (let pct = 15; pct <= 96; pct += 5) {
      const rho = pct / 100;
      const lam = rho * params.c_servers * params.mu_rate;
      const m = calculateLocalMMC({ lambda_rate: lam, mu_rate: params.mu_rate, c_servers: params.c_servers });
      pts.push({
        utilPct: pct,
        wqMinutes: m.wq_minutes !== null ? Number(m.wq_minutes.toFixed(2)) : 0,
        erlangC: m.erlang_c !== null ? Number((m.erlang_c * 100).toFixed(1)) : 0
      });
    }
    return pts;
  }, [params.mu_rate, params.c_servers]);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="panel-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Probability &amp; Linear Algebra Foundations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live connection between matrix capacity feasibility (Ax &ge; d) and non-linear stochastic queueing behavior
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#F1F5F9] dark:bg-[#162338] p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setActiveTab('linear_algebra')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === 'linear_algebra'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Linear Algebra (Ax &ge; d)
          </button>
          <button
            onClick={() => setActiveTab('probability')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === 'probability'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Probability &amp; Markov Chains
          </button>
        </div>
      </div>

      {/* Tab 1: Linear Algebra Resource Allocation */}
      {activeTab === 'linear_algebra' && (
        <div className="space-y-6">
          <div className="panel-card p-4 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-white">Model Separation: </strong>
              The M/M/c waiting time formula (<MathSymbol symbol="W_q" />) is a <em>non-linear</em> rational/exponential function of arrival rate and server count.
              Multi-department staffing bounds, however, form a <em>Linear System of Inequalities</em>{' '}
              <span className="font-mono font-semibold text-blue-700 dark:text-blue-300">Ax &ge; d</span>, solved exactly via Mixed-Integer Linear Programming (<span className="font-mono">min c<sup>T</sup>x</span>).
            </div>
          </div>

          <div className="panel-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Capacity Matrix System: Ax &ge; d
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adjust matrix rates, department demands, hourly costs, and counter caps
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono num-tabular">
                {laResponse && (
                  <>
                    <span className="text-slate-500 dark:text-slate-400">
                      Rank(A): <strong className="text-blue-600 dark:text-blue-400">{laResponse.matrix_rank}</strong>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      &kappa;(A):{' '}
                      <strong className="text-blue-600 dark:text-blue-400">
                        {laResponse.condition_number ?? 'N/A'}
                      </strong>
                    </span>
                  </>
                )}
                <button
                  onClick={() => setLaRequest(DEFAULT_LA_REQUEST)}
                  className="px-2.5 py-1 rounded-md bg-[#F1F5F9] hover:bg-slate-200 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-700 dark:text-slate-200 font-sans font-medium flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            {laError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
                {laError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* Matrix A */}
              <div className="lg:col-span-6 space-y-2">
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300 block font-semibold">
                  Capacity Matrix A (3 &times; 3) [cust/hr per counter]
                </span>
                <div className="panel-well p-3.5 overflow-x-auto">
                  <table className="w-full text-xs font-mono num-tabular">
                    <thead>
                      <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-slate-700/60">
                        <th className="py-2 px-2 text-left font-sans">Dept \ Type</th>
                        {laRequest.counter_type_names.map((name, j) => (
                          <th key={j} className="py-2 px-2 text-center text-[11px] text-blue-600 dark:text-blue-300">
                            {name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
                      {laRequest.capacity_matrix.map((row, i) => (
                        <tr key={i}>
                          <td className="py-2 px-2 text-slate-800 dark:text-slate-200 font-sans font-medium text-[11px]">
                            {laRequest.department_names[i]}
                          </td>
                          {row.map((cell, j) => (
                            <td key={j} className="py-2 px-1.5 text-center">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`${laRequest.department_names[i]} ${laRequest.counter_type_names[j]}`}
                                value={cell}
                                onChange={(e) => handleMatrixCellChange(i, j, Number(e.target.value) || 0)}
                                className="w-14 bg-white dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-700/80 rounded-md px-1.5 py-1 text-center text-slate-900 dark:text-white font-semibold"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-1 flex items-center justify-center text-slate-400 font-bold text-xl">
                &times;
              </div>

              {/* Allocation Vector x */}
              <div className="lg:col-span-2 space-y-2">
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300 block font-semibold">
                  Solution x*
                </span>
                <div className="p-3 rounded-lg bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-800/50 text-xs font-mono space-y-2 text-center num-tabular">
                  {laRequest.counter_type_names.map((name, j) => (
                    <div key={j} className="p-2 rounded-md bg-white dark:bg-[#111C2E]">
                      <span className="text-[10px] font-sans text-slate-500 dark:text-slate-400 block truncate">
                        {name}
                      </span>
                      <span className="text-base font-bold text-blue-700 dark:text-blue-300">
                        x<sub>{j + 1}</sub> = {laResponse ? laResponse.allocation_vector[j] : 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-1 flex items-center justify-center text-slate-400 font-bold text-xl">
                &ge;
              </div>

              {/* Demand Vector d */}
              <div className="lg:col-span-2 space-y-2">
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300 block font-semibold">
                  Demand d
                </span>
                <div className="panel-well p-3 text-xs font-mono space-y-2 text-center num-tabular">
                  {laRequest.department_names.map((name, i) => (
                    <div key={i} className="p-2 rounded-md bg-white dark:bg-[#111C2E]">
                      <span className="text-[10px] font-sans text-slate-500 dark:text-slate-400 block truncate">
                        {name}
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={laRequest.demand_vector[i]}
                        onChange={(e) => handleDemandChange(i, Number(e.target.value) || 0)}
                        className="w-16 bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded px-1.5 py-0.5 text-center text-amber-700 dark:text-amber-300 font-semibold mt-1"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Cost Vector & Upper Bounds */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono num-tabular">
              {laRequest.counter_type_names.map((name, j) => (
                <div key={j} className="panel-well p-3 flex items-center justify-between gap-2">
                  <span className="font-sans font-medium text-slate-700 dark:text-slate-300 truncate">{name}</span>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-slate-400">
                      $
                      <input
                        type="number"
                        min="0"
                        step="5"
                        value={laRequest.cost_per_counter_vector[j]}
                        onChange={(e) => handleCostChange(j, Number(e.target.value) || 0)}
                        className="w-12 ml-0.5 bg-white dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-700 rounded px-1 py-0.5 text-center text-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="text-[11px] text-slate-400">
                      Max
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={(laRequest.max_counters_per_type ?? [10, 8, 12])[j]}
                        onChange={(e) => handleMaxCounterChange(j, Number(e.target.value) || 0)}
                        className="w-11 ml-1 bg-white dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-700 rounded px-1 py-0.5 text-center text-slate-900 dark:text-white"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {/* Departmental Balance Verification */}
            {laResponse && (
              <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono num-tabular">
                  <div className="panel-well p-3.5">
                    <span className="text-[11px] font-sans text-slate-500 block">Minimum Hourly Cost</span>
                    <span className="text-xl font-bold text-slate-900 dark:text-white">
                      ${laResponse.total_cost.toFixed(0)}/hr
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Objective: min cᵀx</span>
                  </div>

                  <div className="panel-well p-3.5">
                    <span className="text-[11px] font-sans text-slate-500 block">Feasibility (Ax &ge; d)</span>
                    <span
                      className={`text-lg font-bold ${
                        laResponse.is_all_demand_satisfied
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {laResponse.is_all_demand_satisfied ? 'FEASIBLE' : 'INFEASIBLE'}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      {laResponse.is_all_demand_satisfied
                        ? 'All departmental demands covered'
                        : 'Raise max counters or capacity rates'}
                    </span>
                  </div>

                  <div className="panel-well p-3.5">
                    <span className="text-[11px] font-sans text-slate-500 block">Slack Vector (Ax &minus; d)</span>
                    <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                      [{laResponse.slack_vector.map((s) => `${s >= 0 ? '+' : ''}${s.toFixed(1)}`).join(', ')}]
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Surplus / deficit per dept (/hr)</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Probability, Markov Chains & Live Connection */}
      {activeTab === 'probability' && (
        <div className="space-y-6">
          {/* Live Application Parameter Connection + Congestion Knee Curve */}
          <div className="panel-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Live Non-Linear Congestion Knee (<MathSymbol symbol="\rho" /> &rarr; <MathSymbol symbol="W_q" />)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Holding <MathSymbol symbol="\mu" /> = {params.mu_rate}/hr and c = {params.c_servers} counters fixed while varying utilization <MathSymbol symbol="\rho" />
                </p>
              </div>
              <div className="text-xs font-mono num-tabular px-2.5 py-1 rounded-md bg-[#F1F5F9] dark:bg-[#162338] text-slate-700 dark:text-slate-200">
                Active Operating Point: &rho; = {metrics.traffic_intensity_percent.toFixed(1)}% &rarr;{' '}
                {metrics.wq_minutes !== null ? `${metrics.wq_minutes.toFixed(2)}m` : '∞'}
              </div>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={kneeCurveData} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kneeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                  <XAxis dataKey="utilPct" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} unit="m" />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      return (
                        <div className="bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 rounded-lg p-2.5 shadow-lg text-xs font-mono num-tabular">
                          <div className="text-slate-500 dark:text-slate-400">Utilization: {label}%</div>
                          <div className="text-blue-600 dark:text-blue-300 font-semibold">
                            Expected Wq: {payload[0].value} min
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area type="monotone" dataKey="wqMinutes" stroke="#3B82F6" strokeWidth={2} fill="url(#kneeFill)" />
                  <ReferenceLine
                    x={Math.min(95, Math.round(metrics.traffic_intensity_percent / 5) * 5)}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{ value: 'Current', position: 'top', fill: '#D97706', fontSize: 10 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="panel-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sigma className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                1. Poisson Arrival Process
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Arrivals occur independently at mean rate <MathSymbol symbol="\lambda" /> = {params.lambda_rate}/hr (mean interarrival gap {(60 / params.lambda_rate).toFixed(2)} min).
              </p>
              <div className="panel-well p-3 font-mono text-xs text-blue-700 dark:text-blue-300 font-semibold">
                P(N(t) = k) = ((&lambda;t)<sup>k</sup> &middot; e<sup>&minus;&lambda;t</sup>) / k!
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Interarrival gaps follow Exp(&lambda;), ensuring independent increments without memory.
              </p>
            </div>

            <div className="panel-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sigma className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                2. Exponential Service &amp; Memoryless Property
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Each open counter serves at rate <MathSymbol symbol="\mu" /> = {params.mu_rate}/hr (mean duration {(60 / params.mu_rate).toFixed(2)} min).
              </p>
              <div className="panel-well p-3 font-mono text-xs text-blue-700 dark:text-blue-300 font-semibold">
                P(S &gt; s + t | S &gt; s) = P(S &gt; t) = e<sup>&minus;&mu;t</sup>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Remaining service time depends only on current occupancy, making the facility a Continuous-Time Markov Chain.
              </p>
            </div>

            <div className="panel-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sigma className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                3. M/M/c Birth–Death Transition Rates
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                With c = {params.c_servers} parallel counters, population transitions satisfy:
              </p>
              <div className="panel-well p-3 font-mono text-xs text-blue-700 dark:text-blue-300 space-y-1 font-semibold num-tabular">
                <div>&lambda;<sub>n</sub> = {params.lambda_rate}/hr (for all n &ge; 0)</div>
                <div>
                  &mu;<sub>n</sub> = min(n, {params.c_servers}) &middot; {params.mu_rate}/hr (ceiling {metrics.total_capacity.toFixed(1)}/hr)
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Stationary equilibrium exists iff &rho; = &lambda;/(c&mu;) = {metrics.traffic_intensity.toFixed(3)} &lt; 1.
              </p>
            </div>

            <div className="panel-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sigma className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                4. Little&rsquo;s Law (Live Verification)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Conservation invariant linking active system occupancy to mean wait time:
              </p>
              <div className="panel-well p-3 font-mono text-xs text-blue-700 dark:text-blue-300 space-y-1 font-semibold num-tabular">
                {metrics.is_stable ? (
                  <>
                    <div>
                      L<sub>q</sub> = &lambda; &middot; W<sub>q</sub> = {params.lambda_rate} &times; {metrics.wq_hours?.toFixed(4)}h = {metrics.lq?.toFixed(2)} cust
                    </div>
                    <div>
                      L = &lambda; &middot; W = {params.lambda_rate} &times; {metrics.w_hours?.toFixed(4)}h = {metrics.l?.toFixed(2)} cust
                    </div>
                  </>
                ) : (
                  <div className="text-rose-600 dark:text-rose-400">
                    System unstable (&rho; &ge; 1): steady-state Little&rsquo;s Law finite limit does not exist.
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Queue population (<MathSymbol symbol="L_q" />) strictly excludes customers in service (a = {metrics.offered_load.toFixed(2)}).
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
