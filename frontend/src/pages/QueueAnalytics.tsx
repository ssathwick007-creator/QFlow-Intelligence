import React, { useMemo } from 'react';
import { QueueParameters, QueueMetrics } from '../types/queue';
import { MathBlock } from '../components/common/MathBlock';
import { MathSymbol } from '../components/common/MathSymbol';
import { StatusBadge } from '../components/common/StatusBadge';
import { calculateLocalMMC } from '../utils/math';
import { Sigma, AlertOctagon, ArrowRight, Calculator } from 'lucide-react';

interface QueueAnalyticsProps {
  params: QueueParameters;
  onChangeParams: (newParams: QueueParameters) => void;
  metrics: QueueMetrics;
  onApplyMinCounters: (minCounters: number) => void;
}

export const QueueAnalytics: React.FC<QueueAnalyticsProps> = ({
  params,
  onChangeParams,
  metrics,
  onApplyMinCounters
}) => {
  const sensitivityRows = useMemo(() => {
    const startC = Math.max(1, params.c_servers - 1);
    const endC = Math.min(30, startC + 4);
    const rows: QueueMetrics[] = [];
    for (let c = startC; c <= endC; c++) {
      rows.push(calculateLocalMMC({ lambda_rate: params.lambda_rate, mu_rate: params.mu_rate, c_servers: c }));
    }
    return rows;
  }, [params.lambda_rate, params.mu_rate, params.c_servers]);

  return (
    <div className="space-y-6">
      {/* Parameter Input Panel */}
      <div className="panel-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              M/M/c Parameter Formulation
            </h2>
          </div>
          <StatusBadge status={metrics.status} size="md" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
              Arrival Rate (<MathSymbol symbol="\lambda" />)
            </label>
            <div className="relative">
              <input
                type="number"
                min="0.5"
                max="300"
                step="0.5"
                value={params.lambda_rate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val > 0) {
                    onChangeParams({ ...params, lambda_rate: Math.min(300, Math.max(0.5, val)) });
                  }
                }}
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 font-mono font-semibold num-tabular focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">cust/hr</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Mean Poisson arrival rate entering system
            </span>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
              Service Rate per Counter (<MathSymbol symbol="\mu" />)
            </label>
            <div className="relative">
              <input
                type="number"
                min="0.5"
                max="200"
                step="0.5"
                value={params.mu_rate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val > 0) {
                    onChangeParams({ ...params, mu_rate: Math.min(200, Math.max(0.5, val)) });
                  }
                }}
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 font-mono font-semibold num-tabular focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">cust/hr</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Exponential service capacity per open counter
            </span>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
              Active Service Counters (<span className="font-mono">c</span>)
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                max="50"
                step="1"
                value={params.c_servers}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 1) {
                    onChangeParams({ ...params, c_servers: Math.min(50, Math.max(1, Math.round(val))) });
                  }
                }}
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 font-mono font-semibold num-tabular focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">channels</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Parallel FCFS service stations
            </span>
          </div>
        </div>
      </div>

      {/* Stability Overload Alert */}
      {!metrics.is_stable && (
        <div className="panel-card p-5 bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 space-y-3">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                Steady-State Stability Violated (&rho; = {metrics.traffic_intensity.toFixed(3)} &ge; 1.0)
              </h3>
              <p className="text-xs text-rose-700 dark:text-rose-200/90 mt-1 leading-relaxed">
                Under M/M/c theory, finite steady-state waiting metrics require <span className="font-mono">&rho; = &lambda;/(c&mu;) &lt; 1</span>.
                Because arrival demand ({metrics.lambda_rate.toFixed(1)}/hr) exceeds service capacity ({metrics.total_capacity.toFixed(1)}/hr),
                the backlog expands unboundedly at <strong>+{metrics.deficit_rate.toFixed(1)} customers/hr</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-rose-200/70 dark:border-rose-800/40 text-xs">
            <span className="text-rose-900 dark:text-slate-300">
              Minimum counters required to restore ergodicity:{' '}
              <strong className="font-mono">{metrics.min_servers_needed} counters</strong>
            </span>
            <button
              onClick={() => onApplyMinCounters(metrics.min_servers_needed)}
              className="py-1.5 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Apply {metrics.min_servers_needed} Counters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Steady-State Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 num-tabular">
        <div className="panel-card p-5 space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
            <span>Traffic Intensity (<MathSymbol symbol="\rho" />)</span>
            <MathSymbol symbol="\lambda / (c\mu)" className="text-blue-600 dark:text-blue-400 text-[11px]" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {metrics.traffic_intensity.toFixed(4)}
          </div>
          <div className={`text-xs font-mono font-medium ${metrics.traffic_intensity < 1 ? 'text-teal-700 dark:text-teal-300' : 'text-rose-600 dark:text-rose-400'}`}>
            {metrics.traffic_intensity_percent.toFixed(1)}% utilization
          </div>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            Steady-state requires &rho; &lt; 1.
          </p>
        </div>

        <div className="panel-card p-5 space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
            <span>Empty System Prob (<MathSymbol symbol="P_0" />)</span>
            <MathSymbol symbol="P_0" className="text-blue-600 dark:text-blue-400 text-[11px]" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {metrics.p0 !== null ? `${(metrics.p0 * 100).toFixed(2)}%` : '0.00%'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {metrics.p0 !== null ? `p₀ = ${metrics.p0.toFixed(4)}` : 'System never empties'}
          </div>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            Probability of zero customers in facility.
          </p>
        </div>

        <div className="panel-card p-5 space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
            <span>Delay Probability</span>
            <MathSymbol symbol="P(W > 0)" className="text-blue-600 dark:text-blue-400 text-[11px]" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {metrics.erlang_c !== null ? `${(metrics.erlang_c * 100).toFixed(1)}%` : '100.0%'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">Erlang C Function</div>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            Probability all {params.c_servers} counters are occupied.
          </p>
        </div>

        <div className="panel-card p-5 space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
            <span>Avg Queue Wait</span>
            <MathSymbol symbol="W_q = L_q / \lambda" className="text-blue-600 dark:text-blue-400 text-[11px]" />
          </div>
          <div className="text-2xl font-bold font-mono text-blue-700 dark:text-blue-300">
            {metrics.wq_minutes !== null ? `${metrics.wq_minutes.toFixed(2)} min` : 'Unbounded'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {metrics.wq_hours !== null ? `${metrics.wq_hours.toFixed(5)} hrs` : 'Infinite delay'}
          </div>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            Expected delay before service commences.
          </p>
        </div>
      </div>

      {/* Secondary Little's Law Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 num-tabular">
        <div className="panel-card px-4 py-3.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Queue Length (<MathSymbol symbol="L_q" />)
          </span>
          <span className="text-lg font-semibold font-mono text-slate-900 dark:text-white">
            {metrics.lq !== null ? `${metrics.lq.toFixed(2)} cust` : '∞'}
          </span>
          <span className="text-[11px] text-slate-400 block">Waiting line population</span>
        </div>

        <div className="panel-card px-4 py-3.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            System Population (<span className="font-mono">L</span>)
          </span>
          <span className="text-lg font-semibold font-mono text-slate-900 dark:text-white">
            {metrics.l !== null ? `${metrics.l.toFixed(2)} cust` : '∞'}
          </span>
          <span className="text-[11px] text-slate-400 block">Queue + in active service</span>
        </div>

        <div className="panel-card px-4 py-3.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Total System Time (<span className="font-mono">W</span>)
          </span>
          <span className="text-lg font-semibold font-mono text-slate-900 dark:text-white">
            {metrics.w_minutes !== null ? `${metrics.w_minutes.toFixed(2)} min` : '∞'}
          </span>
          <span className="text-[11px] text-slate-400 block">
            <MathSymbol symbol="W_q + (1 / \mu)" />
          </span>
        </div>

        <div className="panel-card px-4 py-3.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Total Capacity (<MathSymbol symbol="c \cdot \mu" />)
          </span>
          <span className="text-lg font-semibold font-mono text-teal-700 dark:text-teal-300">
            {metrics.total_capacity.toFixed(1)} /hr
          </span>
          <span className="text-[11px] text-slate-400 block">Aggregate service ceiling</span>
        </div>
      </div>

      {/* Counter Count Sensitivity Strip */}
      <div className="panel-card p-5 sm:p-6 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Counter Sensitivity Neighborhood
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comparing how adjacent counter counts alter utilization and expected delay at &lambda; = {params.lambda_rate}/hr
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono num-tabular">
            <thead className="bg-[#F1F5F9] dark:bg-[#162338] text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-2 px-3 rounded-tl-lg">Counters (c)</th>
                <th className="py-2 px-3">Utilization (&rho;)</th>
                <th className="py-2 px-3">Erlang C</th>
                <th className="py-2 px-3">Queue (<MathSymbol symbol="L_q" />)</th>
                <th className="py-2 px-3">Avg Wait (<MathSymbol symbol="W_q" />)</th>
                <th className="py-2 px-3 rounded-tr-lg">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {sensitivityRows.map((row) => {
                const isSelected = row.c_servers === params.c_servers;
                return (
                  <tr
                    key={row.c_servers}
                    className={isSelected ? 'bg-blue-50/70 dark:bg-blue-950/30 font-semibold' : 'hover:bg-slate-50/80 dark:hover:bg-[#162338]/50'}
                  >
                    <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                      {row.c_servers} {isSelected && <span className="text-[10px] text-blue-600 dark:text-blue-400 ml-1">(Active)</span>}
                    </td>
                    <td className={`py-2 px-3 ${row.is_stable ? 'text-slate-700 dark:text-slate-300' : 'text-rose-600 dark:text-rose-400'}`}>
                      {row.traffic_intensity_percent.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                      {row.erlang_c !== null ? `${(row.erlang_c * 100).toFixed(1)}%` : '100%'}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                      {row.lq !== null ? row.lq.toFixed(2) : '∞'}
                    </td>
                    <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                      {row.wq_minutes !== null ? `${row.wq_minutes.toFixed(2)} min` : 'Unstable'}
                    </td>
                    <td className="py-2 px-3">
                      {!isSelected && (
                        <button
                          onClick={() => onApplyMinCounters(row.c_servers)}
                          className="px-2 py-1 rounded bg-[#F1F5F9] hover:bg-slate-200 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-700 dark:text-slate-200 text-[11px]"
                        >
                          Use {row.c_servers}c
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Step-by-Step Mathematical Derivations */}
      <div className="panel-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <Sigma className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Step-by-Step Numerical Derivations
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Expand any step to inspect analytical equations &amp; substituted values
          </span>
        </div>

        <MathBlock steps={metrics.math_steps} />
      </div>
    </div>
  );
};
