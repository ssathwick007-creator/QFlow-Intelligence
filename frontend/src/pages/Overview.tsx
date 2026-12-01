import React from 'react';
import { QueueMetrics, SimulationResult, OptimizerResult } from '../types/queue';
import { MetricCard } from '../components/common/MetricCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { PerformanceChart } from '../components/charts/PerformanceChart';
import {
  Users,
  Clock,
  Timer,
  UserPlus,
  ShieldCheck,
  Percent,
  Layers,
  TrendingUp,
  AlertCircle,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Play
} from 'lucide-react';

interface OverviewProps {
  metrics: QueueMetrics;
  batchSimulation: SimulationResult | null;
  optimizerResult: OptimizerResult | null;
  insights: string[];
  isLoading?: boolean;
  onApplyRecommendation: (recommended: number) => void;
  onNavigateToOptimizer: () => void;
  onNavigateToSimulation: () => void;
}

export const Overview: React.FC<OverviewProps> = ({
  metrics,
  batchSimulation,
  optimizerResult,
  insights,
  isLoading = false,
  onApplyRecommendation,
  onNavigateToOptimizer,
  onNavigateToSimulation
}) => {
  const avgServiceTimeMin = 60.0 / metrics.mu_rate;
  const timeSeries = batchSimulation?.time_series ?? [];
  const counterStats = batchSimulation?.counter_stats ?? [];

  const capacityRatioPct = Math.min(100, (metrics.lambda_rate / Math.max(0.01, metrics.total_capacity)) * 100);
  const barColor = !metrics.is_stable
    ? 'bg-rose-500'
    : metrics.traffic_intensity_percent >= 85
    ? 'bg-amber-500'
    : 'bg-teal-500';

  return (
    <div className="space-y-6">
      {/* System Operating Health Panel */}
      <section className="panel-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={metrics.status} size="lg" />
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 num-tabular">
              Offered Load: <strong className="text-slate-800 dark:text-slate-200">{metrics.offered_load.toFixed(2)} Erlangs</strong>
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {metrics.stability_message}
          </p>
        </div>

        {/* Demand vs Capacity Bar */}
        <div className="lg:w-80 space-y-2 flex-shrink-0">
          <div className="flex items-center justify-between text-xs num-tabular">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Demand vs. Capacity</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {metrics.lambda_rate.toFixed(1)} / {metrics.total_capacity.toFixed(1)} cust/hr
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#162338] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${capacityRatioPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 num-tabular">
            <span>Utilization: {metrics.traffic_intensity_percent.toFixed(1)}%</span>
            <span>Throughput: {metrics.throughput.toFixed(1)}/hr</span>
          </div>
        </div>
      </section>

      {/* Tier 1: Primary Decision KPIs (4 Core Indicators) */}
      <section aria-label="Primary congestion metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          tier="primary"
          label="Avg Waiting Time"
          value={metrics.wq_minutes !== null ? metrics.wq_minutes.toFixed(2) : 'Unbounded'}
          unit={metrics.wq_minutes !== null ? 'min' : undefined}
          subValue={metrics.w_minutes !== null ? `Total time in facility: ${metrics.w_minutes.toFixed(2)}m` : 'Exceeds capacity'}
          icon={Clock}
          status={!metrics.is_stable ? 'danger' : metrics.wq_minutes && metrics.wq_minutes > 5 ? 'warning' : 'good'}
          formulaSymbol="W_q"
          description="Expected delay before counter service starts (Little’s Law)."
        />

        <MetricCard
          tier="primary"
          label="Expected Queue Length"
          value={metrics.lq !== null ? metrics.lq.toFixed(2) : 'Overflow'}
          unit={metrics.lq !== null ? 'customers' : undefined}
          subValue={metrics.l !== null ? `Total in system: ${metrics.l.toFixed(2)}` : `Growing +${metrics.deficit_rate.toFixed(1)}/hr`}
          icon={Users}
          status={!metrics.is_stable ? 'danger' : metrics.lq && metrics.lq > 5 ? 'warning' : 'normal'}
          formulaSymbol="L_q"
          description="Average customers waiting in line, excluding active service."
        />

        <MetricCard
          tier="primary"
          label="System Utilization"
          value={`${metrics.traffic_intensity_percent.toFixed(1)}%`}
          subValue={metrics.traffic_intensity < 1 ? `Idle headroom: ${(100 - metrics.traffic_intensity_percent).toFixed(1)}%` : 'Stability violated (≥ 100%)'}
          icon={Percent}
          status={
            !metrics.is_stable
              ? 'danger'
              : metrics.traffic_intensity_percent >= 85
              ? 'warning'
              : 'good'
          }
          formulaSymbol="\rho"
          description="Fraction of combined counter capacity actively occupied."
        />

        <MetricCard
          tier="primary"
          label="Active Counters"
          value={metrics.c_servers}
          unit={metrics.c_servers === 1 ? 'channel' : 'channels'}
          subValue={
            !metrics.is_stable
              ? `Requires ≥ ${metrics.min_servers_needed} to stabilize`
              : optimizerResult && optimizerResult.recommended_counters !== metrics.c_servers
              ? `Optimizer suggests ${optimizerResult.recommended_counters}`
              : 'Parallel FCFS stations'
          }
          icon={Layers}
          status={!metrics.is_stable ? 'danger' : 'info'}
          formulaSymbol="c"
          description="Open physical or virtual workstations serving the queue."
        />
      </section>

      {/* Tier 2: Supporting Operational Flow Rates (Compact Strip) */}
      <section aria-label="Supporting flow rates" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          tier="secondary"
          label="Arrival Rate"
          value={metrics.lambda_rate.toFixed(1)}
          unit="cust/hr"
          subValue={`Mean gap: ${(60.0 / metrics.lambda_rate).toFixed(2)}m`}
          icon={UserPlus}
          status="info"
          formulaSymbol="\lambda"
          description="Mean Poisson arrival rate entering the service environment."
        />

        <MetricCard
          tier="secondary"
          label="Mean Service Time"
          value={avgServiceTimeMin.toFixed(2)}
          unit="min"
          subValue={`Rate: ${metrics.mu_rate.toFixed(1)}/hr/counter`}
          icon={Timer}
          status="normal"
          formulaSymbol="1/\mu"
          description="Expected duration spent actively serving one customer."
        />

        <MetricCard
          tier="secondary"
          label="Service Capacity"
          value={metrics.total_capacity.toFixed(1)}
          unit="cust/hr"
          subValue={`${metrics.c_servers} × ${metrics.mu_rate.toFixed(1)} /hr`}
          icon={ShieldCheck}
          status={!metrics.is_stable ? 'danger' : 'normal'}
          formulaSymbol="c \cdot \mu"
          description="Combined theoretical service throughput across all open counters."
        />

        <MetricCard
          tier="secondary"
          label="Effective Throughput"
          value={metrics.throughput.toFixed(1)}
          unit="cust/hr"
          subValue={metrics.is_stable ? 'Matches 100% arrivals' : 'Saturated at capacity'}
          icon={TrendingUp}
          status={metrics.is_stable ? 'good' : 'warning'}
          formulaSymbol="\gamma"
          description="Completed customer departures per hour."
        />
      </section>

      {/* Telemetry Chart & Counter Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <PerformanceChart
            data={timeSeries}
            capacityThreshold={metrics.total_capacity}
            theoreticalLq={metrics.lq}
            theoreticalWqMinutes={metrics.wq_minutes}
            isLoading={isLoading}
          />
        </div>

        {/* Counter Utilization & Simulated Workload */}
        <div className="lg:col-span-4 panel-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Counter Workload Distribution
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {counterStats.length > 0 ? 'Theoretical rate & 60m DES served count' : 'Steady-state channel allocation'}
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                {metrics.c_servers} Active
              </span>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto overscroll-contain pr-1">
              {Array.from({ length: metrics.c_servers }).map((_, idx) => {
                const counterNum = idx + 1;
                const stat = counterStats[idx];
                const utilPct = stat ? stat.utilization_percent : Math.min(100, metrics.traffic_intensity_percent);
                const utilColor = !metrics.is_stable
                  ? 'bg-rose-500'
                  : utilPct >= 85
                  ? 'bg-amber-500'
                  : 'bg-teal-500';

                return (
                  <div key={counterNum} className="panel-well p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs num-tabular">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                          Counter {counterNum}
                        </span>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white dark:bg-[#0B1220] text-slate-500 dark:text-slate-400">
                          {metrics.is_stable ? 'Active' : 'Saturated'}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {utilPct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200/80 dark:bg-[#0B1220] rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${utilColor}`}
                        style={{ width: `${Math.min(100, utilPct)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono num-tabular">
                      <span>Cap: {metrics.mu_rate}/hr</span>
                      <span>{stat ? `Served: ${stat.customers_served} (1hr)` : 'FCFS channel'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={onNavigateToSimulation}
            className="w-full py-2 px-3.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 dark:bg-[#162338] dark:hover:bg-[#1D2E49] text-slate-800 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Inspect Live Visual Simulation</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Diagnostic Insights & Resource Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 panel-card p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              System Diagnostics & Mathematical Insights
            </h3>
          </div>

          <div className="space-y-2.5">
            {insights.length > 0 ? (
              insights.map((ins, i) => (
                <div
                  key={i}
                  className="panel-well p-3.5 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{ins}</span>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-500 py-4 text-center">Calculating diagnostics...</div>
            )}
          </div>
        </div>

        {/* Optimization Recommendation Card */}
        <div className="lg:col-span-5 panel-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Resource Allocation Recommendation
                </h3>
              </div>
              {optimizerResult && (
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-medium">
                  {optimizerResult.recommended_counters === optimizerResult.current_counters ? 'Optimal' : 'Actionable'}
                </span>
              )}
            </div>

            {optimizerResult ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3 text-center num-tabular">
                  <div className="panel-well p-3">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Current</span>
                    <span className="text-2xl font-bold font-mono text-slate-800 dark:text-slate-100">
                      {optimizerResult.current_counters}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 font-mono">
                      {optimizerResult.current_metrics.wq_minutes !== null
                        ? `${optimizerResult.current_metrics.wq_minutes.toFixed(2)}m wait`
                        : 'Unstable'}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/50">
                    <span className="text-[11px] text-blue-700 dark:text-blue-300 font-medium block">Recommended</span>
                    <span className="text-2xl font-bold font-mono text-blue-700 dark:text-blue-300">
                      {optimizerResult.recommended_counters}
                    </span>
                    <span className="text-[11px] text-teal-700 dark:text-teal-300 font-medium block mt-0.5 font-mono">
                      {optimizerResult.recommended_metrics.wq_minutes !== null
                        ? `${optimizerResult.recommended_metrics.wq_minutes.toFixed(2)}m wait`
                        : 'Stable'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {optimizerResult.recommendation_summary}
                </p>

                <div className="flex items-center justify-between text-xs pt-1 num-tabular">
                  <span className="text-slate-500 dark:text-slate-400">Expected wait reduction</span>
                  <strong className="font-mono text-teal-700 dark:text-teal-300">
                    {optimizerResult.waiting_time_reduction_percent.toFixed(1)}%
                  </strong>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-6 text-center">Evaluating staffing options...</div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {optimizerResult && optimizerResult.recommended_counters !== optimizerResult.current_counters && (
              <button
                onClick={() => onApplyRecommendation(optimizerResult.recommended_counters)}
                className="flex-1 py-2 px-3 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-medium text-xs transition-colors"
              >
                Apply {optimizerResult.recommended_counters} Counters
              </button>
            )}
            <button
              onClick={onNavigateToOptimizer}
              className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Open Optimizer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
