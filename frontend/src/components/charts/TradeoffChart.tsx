import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { ServerEvaluationRow } from '../../types/queue';

interface TradeoffChartProps {
  evaluations: ServerEvaluationRow[];
  currentCounters: number;
  recommendedCounters: number;
  targetWaitMinutes?: number;
}

export const TradeoffChart: React.FC<TradeoffChartProps> = ({
  evaluations,
  currentCounters,
  recommendedCounters,
  targetWaitMinutes
}) => {
  const chartData = evaluations
    .filter((e) => e.is_stable && e.wq_minutes !== null)
    .map((e) => ({
      servers: `${e.servers}c`,
      serversCount: e.servers,
      waitTime: e.wq_minutes,
      queueLength: e.lq,
      serverCost: e.cost_servers_per_hour,
      waitingCost: e.cost_waiting_per_hour,
      totalCost: e.total_cost_per_hour,
      isFeasible: e.is_feasible
    }));

  if (chartData.length === 0) {
    return (
      <div className="panel-card p-6 text-center text-slate-500 dark:text-slate-400 text-xs">
        No stable counter configurations exist within the configured minimum–maximum server range. Increase the maximum counter limit to view the cost–delay trade-off curve.
      </div>
    );
  }

  return (
    <div className="panel-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Capacity vs. Economic Cost Trade-Off Curve
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Combined hourly staffing + waiting penalty ($/hr) compared against average delay (min)
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-mono num-tabular">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Current: {currentCounters}c
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 font-semibold">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            Optimal: {recommendedCounters}c
          </span>
        </div>
      </div>

      <div className="h-[290px] w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 16, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />

            <XAxis dataKey="servers" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />

            <YAxis
              yAxisId="left"
              stroke="#D97706"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="m"
            />

            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#3B82F6"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="$"
            />

            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                return (
                  <div className="bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 rounded-lg p-3 shadow-lg text-xs num-tabular">
                    <div className="text-slate-500 dark:text-slate-400 font-medium mb-1.5 pb-1 border-b border-slate-200/70 dark:border-slate-700/60">
                      Allocation: {label} Counters
                    </div>
                    <div className="space-y-1">
                      {payload.map((entry: any, index: number) => (
                        <div key={`item-${index}`} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            {entry.name}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {entry.name.includes('Cost')
                              ? `$${Number(entry.value).toFixed(2)}/hr`
                              : `${Number(entry.value).toFixed(2)} min`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }}
            />

            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="circle" />

            <Bar
              yAxisId="right"
              dataKey="totalCost"
              name="Total Hourly Cost ($/hr)"
              fill="#3B82F6"
              opacity={0.6}
              radius={[4, 4, 0, 0]}
            />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="waitTime"
              name="Avg Waiting Time (min)"
              stroke="#D97706"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#D97706' }}
              activeDot={{ r: 5 }}
            />

            {targetWaitMinutes !== undefined && (
              <ReferenceLine
                yAxisId="left"
                y={targetWaitMinutes}
                stroke="#64748B"
                strokeDasharray="3 3"
                label={{
                  value: `SLA ${targetWaitMinutes}m`,
                  position: 'insideTopLeft',
                  fill: '#64748B',
                  fontSize: 10
                }}
              />
            )}

            <ReferenceLine
              yAxisId="left"
              x={`${recommendedCounters}c`}
              stroke="#0F766E"
              strokeDasharray="4 4"
              strokeWidth={2}
              label={{
                value: 'Optimal',
                position: 'top',
                fill: '#0F766E',
                fontSize: 10,
                fontWeight: 600
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
