import React from 'react';
import {
  OptimizerInput,
  OptimizerResult,
  OptimizerConstraints,
  QueueParameters
} from '../types/queue';
import { TradeoffChart } from '../components/charts/TradeoffChart';
import { MathSymbol } from '../components/common/MathSymbol';
import { SlidersHorizontal, CheckCircle2, ArrowRight, Award, Info } from 'lucide-react';

interface ResourceOptimizerProps {
  params: QueueParameters;
  onChangeParams: (newParams: QueueParameters) => void;
  optimizerInput: OptimizerInput;
  optimizerResult: OptimizerResult | null;
  onRunOptimization: (newConstraints: OptimizerConstraints) => void;
  onApplyRecommendation: (recommendedCounters: number) => void;
}

export const ResourceOptimizer: React.FC<ResourceOptimizerProps> = ({
  params,
  onChangeParams,
  optimizerInput,
  optimizerResult,
  onRunOptimization,
  onApplyRecommendation
}) => {
  const constraints = optimizerInput.constraints;

  const updateConstraint = (patch: Partial<OptimizerConstraints>) => {
    onRunOptimization({ ...constraints, ...patch });
  };

  return (
    <div className="space-y-6">
      {/* Demand & Staffing Bounds + SLA Criteria */}
      <div className="panel-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Optimization Criteria, Demand &amp; Constraints
            </h2>
          </div>

          <div className="flex items-center gap-1 bg-[#F1F5F9] dark:bg-[#162338] p-1 rounded-lg text-xs font-medium">
            <button
              onClick={() => updateConstraint({ mode: 'MIN_RESOURCE' })}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                constraints.mode === 'MIN_RESOURCE'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Mode 1: Minimum Counters
            </button>
            <button
              onClick={() => updateConstraint({ mode: 'BALANCED_EFFICIENCY' })}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                constraints.mode === 'BALANCED_EFFICIENCY'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Mode 2: Balanced Cost
            </button>
          </div>
        </div>

        {/* Row 1: Queue Demand & Server Search Range */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs num-tabular">
          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Arrival Rate (<MathSymbol symbol="\lambda" />)
            </label>
            <input
              type="number"
              min="0.5"
              max="300"
              step="0.5"
              value={params.lambda_rate}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v > 0) onChangeParams({ ...params, lambda_rate: Math.min(300, v) });
              }}
              className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">cust / hr</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Service Rate (<MathSymbol symbol="\mu" />)
            </label>
            <input
              type="number"
              min="0.5"
              max="200"
              step="0.5"
              value={params.mu_rate}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v > 0) onChangeParams({ ...params, mu_rate: Math.min(200, v) });
              }}
              className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">cust / hr / counter</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Available Counters (<span className="font-mono">c</span>)
            </label>
            <input
              type="number"
              min="1"
              max="50"
              step="1"
              value={params.c_servers}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 1) onChangeParams({ ...params, c_servers: Math.min(50, Math.round(v)) });
              }}
              className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Current baseline</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Min Counters
            </label>
            <input
              type="number"
              min="1"
              max={constraints.max_servers}
              value={constraints.min_servers}
              onChange={(e) => {
                const v = Math.max(1, Math.min(constraints.max_servers, Math.round(Number(e.target.value) || 1)));
                updateConstraint({ min_servers: v });
              }}
              className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Search lower bound</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Max Counters
            </label>
            <input
              type="number"
              min={constraints.min_servers}
              max="50"
              value={constraints.max_servers}
              onChange={(e) => {
                const v = Math.max(constraints.min_servers, Math.min(50, Math.round(Number(e.target.value) || 12)));
                updateConstraint({ max_servers: v });
              }}
              className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Search upper cap</span>
          </div>
        </div>

        {/* Row 2: SLA & Economic Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs num-tabular pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Waiting-Time Target (SLA)
            </label>
            <div className="relative">
              <input
                type="number"
                min="0.5"
                max="120"
                step="0.5"
                value={constraints.target_max_wait_time_minutes}
                onChange={(e) =>
                  updateConstraint({
                    target_max_wait_time_minutes: Math.max(0.5, Number(e.target.value) || 0.5)
                  })
                }
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
              />
              <span className="absolute right-3 top-2 text-slate-400 font-mono">min</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Max acceptable <MathSymbol symbol="W_q" /></span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Utilization Ceiling
            </label>
            <div className="relative">
              <input
                type="number"
                min="30"
                max="98"
                step="1"
                value={constraints.max_acceptable_utilization_percent}
                onChange={(e) =>
                  updateConstraint({
                    max_acceptable_utilization_percent: Math.min(98, Math.max(30, Number(e.target.value) || 85))
                  })
                }
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
              />
              <span className="absolute right-3 top-2 text-slate-400 font-mono">%</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Keeps <MathSymbol symbol="\rho" /> below congestion knee</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Counter Operating Cost
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="5"
                value={constraints.cost_per_counter_hour}
                onChange={(e) =>
                  updateConstraint({ cost_per_counter_hour: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
              />
              <span className="absolute right-3 top-2 text-slate-400 font-mono">$/hr</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Staff wage + workstation cost</span>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-300 font-medium block mb-1">
              Customer Wait Penalty
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="5"
                value={constraints.cost_per_customer_wait_hour}
                onChange={(e) =>
                  updateConstraint({ cost_per_customer_wait_hour: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 rounded-lg px-3 py-2 font-mono font-semibold text-slate-900 dark:text-white"
              />
              <span className="absolute right-3 top-2 text-slate-400 font-mono">$/hr</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Per customer-hour in queue</span>
          </div>
        </div>

        {/* Objective Function Explanation + Apply Button */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
            <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
            <span>
              {constraints.mode === 'MIN_RESOURCE' ? (
                <>
                  <strong>Objective (Mode 1):</strong> Find smallest integer{' '}
                  <span className="font-mono">c &isin; [{constraints.min_servers}, {constraints.max_servers}]</span>{' '}
                  such that <span className="font-mono">&rho;(c) &lt; 1</span>,{' '}
                  <span className="font-mono">W<sub>q</sub>(c) &le; {constraints.target_max_wait_time_minutes}m</span>, and{' '}
                  <span className="font-mono">&rho;(c) &le; {constraints.max_acceptable_utilization_percent}%</span>.
                </>
              ) : (
                <>
                  <strong>Objective (Mode 2):</strong> Minimize total hourly cost{' '}
                  <span className="font-mono">
                    Z(c) = c &middot; C<sub>s</sub> + &lambda; &middot; W<sub>q</sub>(c) &middot; C<sub>w</sub>
                  </span>{' '}
                  across all stable allocations (<span className="font-mono">&rho;(c) &lt; 1</span>).
                </>
              )}
            </span>
          </div>

          <button
            onClick={() => onRunOptimization(constraints)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition-colors flex items-center gap-2"
          >
            <span>Run Optimization</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recommended Output Hero Panel */}
      {optimizerResult && (
        <div className="panel-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">
                    Optimization Result
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-medium ${
                      optimizerResult.is_recommendation_feasible
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {optimizerResult.is_recommendation_feasible ? 'All Constraints Satisfied' : 'Best Stable Fallback'}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                  Recommended Allocation: {optimizerResult.recommended_counters} Active Counters
                </h3>
              </div>
            </div>

            {optimizerResult.recommended_counters !== optimizerResult.current_counters && (
              <button
                onClick={() => onApplyRecommendation(optimizerResult.recommended_counters)}
                className="py-2 px-4 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-medium text-xs flex items-center gap-2 transition-colors"
              >
                <span>Apply {optimizerResult.recommended_counters} Counters</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono num-tabular">
            <div className="panel-well p-4 space-y-1">
              <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">
                Expected Wait (<MathSymbol symbol="W_q" />)
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400 line-through">
                  {optimizerResult.current_metrics.wq_minutes !== null
                    ? `${optimizerResult.current_metrics.wq_minutes.toFixed(2)}m`
                    : 'Unstable'}
                </span>
                <span className="text-lg font-bold text-teal-700 dark:text-teal-300">
                  {optimizerResult.recommended_metrics.wq_minutes !== null
                    ? `${optimizerResult.recommended_metrics.wq_minutes.toFixed(2)} min`
                    : 'Stable'}
                </span>
              </div>
              <span className="text-[11px] text-teal-700 dark:text-teal-300 block">
                &darr; {optimizerResult.waiting_time_reduction_percent.toFixed(1)}% change
              </span>
            </div>

            <div className="panel-well p-4 space-y-1">
              <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">
                Queue Backlog (<MathSymbol symbol="L_q" />)
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400 line-through">
                  {optimizerResult.current_metrics.lq !== null
                    ? `${optimizerResult.current_metrics.lq.toFixed(2)}`
                    : '∞'}
                </span>
                <span className="text-lg font-bold text-blue-600 dark:text-blue-300">
                  {optimizerResult.recommended_metrics.lq !== null
                    ? `${optimizerResult.recommended_metrics.lq.toFixed(2)} cust`
                    : '0.00'}
                </span>
              </div>
              <span className="text-[11px] text-blue-600 dark:text-blue-300 block">
                &darr; {optimizerResult.queue_length_reduction_percent.toFixed(1)}% backlog cut
              </span>
            </div>

            <div className="panel-well p-4 space-y-1">
              <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">
                Server Utilization (<MathSymbol symbol="\rho" />)
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400">
                  {optimizerResult.current_metrics.traffic_intensity_percent.toFixed(1)}%
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {optimizerResult.recommended_metrics.traffic_intensity_percent.toFixed(1)}%
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Target &le; {constraints.max_acceptable_utilization_percent}%
              </span>
            </div>

            <div className="panel-well p-4 space-y-1">
              <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">
                Staffing Cost
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-slate-400">
                  ${(optimizerResult.current_counters * constraints.cost_per_counter_hour).toFixed(0)}/hr
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  ${(optimizerResult.recommended_counters * constraints.cost_per_counter_hour).toFixed(0)}/hr
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                ${constraints.cost_per_counter_hour}/counter/hr
              </span>
            </div>
          </div>

          <div className="panel-well p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <strong className="text-slate-900 dark:text-white">Explanation: </strong>
            {optimizerResult.explanation_narrative}
          </div>
        </div>
      )}

      {optimizerResult && (
        <TradeoffChart
          evaluations={optimizerResult.evaluations}
          currentCounters={optimizerResult.current_counters}
          recommendedCounters={optimizerResult.recommended_counters}
          targetWaitMinutes={constraints.target_max_wait_time_minutes}
        />
      )}

      {/* Full Evaluation Matrix */}
      {optimizerResult && (
        <div className="panel-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Candidate Counter Evaluation Matrix
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspecting c = {constraints.min_servers} to {constraints.max_servers} parallel counters
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Mode: {constraints.mode}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono num-tabular">
              <thead className="bg-[#F1F5F9] dark:bg-[#162338] text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 rounded-tl-lg">Counters</th>
                  <th className="py-2.5 px-3">Stability</th>
                  <th className="py-2.5 px-3">Util (<MathSymbol symbol="\rho" />)</th>
                  <th className="py-2.5 px-3">Wait (<MathSymbol symbol="W_q" />)</th>
                  <th className="py-2.5 px-3">Queue (<MathSymbol symbol="L_q" />)</th>
                  <th className="py-2.5 px-3">Server Cost</th>
                  <th className="py-2.5 px-3">Wait Cost</th>
                  <th className="py-2.5 px-3">Total Cost</th>
                  <th className="py-2.5 px-3">SLA Status</th>
                  <th className="py-2.5 px-3 rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {optimizerResult.evaluations.map((row) => {
                  const isCurrent = row.servers === optimizerResult.current_counters;
                  const isRecommended = row.servers === optimizerResult.recommended_counters;
                  return (
                    <tr
                      key={row.servers}
                      className={`transition-colors ${
                        isRecommended
                          ? 'bg-teal-50/60 dark:bg-teal-950/25 font-semibold'
                          : isCurrent
                          ? 'bg-amber-50/60 dark:bg-amber-950/20'
                          : 'hover:bg-slate-50/80 dark:hover:bg-[#162338]/50'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{row.servers}</span>
                        {isRecommended && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-700 text-white font-sans">
                            Optimal
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-600 text-white font-sans">
                            Current
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.is_stable ? (
                          <span className="text-teal-700 dark:text-teal-300">Stable</span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">Unstable</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.utilization_percent.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3">
                        {row.wq_minutes !== null ? (
                          <span
                            className={
                              row.satisfies_wait_target
                                ? 'text-teal-700 dark:text-teal-300'
                                : 'text-amber-600 dark:text-amber-400'
                            }
                          >
                            {row.wq_minutes.toFixed(2)}m
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">∞</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.lq !== null ? row.lq.toFixed(2) : '∞'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        ${row.cost_servers_per_hour.toFixed(0)}/hr
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {row.cost_waiting_per_hour !== null ? `$${row.cost_waiting_per_hour.toFixed(1)}/hr` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {row.total_cost_per_hour !== null ? `$${row.total_cost_per_hour.toFixed(1)}/hr` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        {row.is_feasible ? (
                          <span className="text-teal-700 dark:text-teal-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Feasible
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Met</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <button
                          onClick={() => onApplyRecommendation(row.servers)}
                          className="px-2.5 py-1 rounded bg-[#F1F5F9] hover:bg-slate-200 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-700 dark:text-slate-200 text-[11px] font-medium transition-colors"
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
