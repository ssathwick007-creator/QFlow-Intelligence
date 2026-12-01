import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { SimulationTimeSeriesPoint } from '../../types/queue';
import { MathSymbol } from '../common/MathSymbol';

interface PerformanceChartProps {
  data: SimulationTimeSeriesPoint[];
  capacityThreshold?: number;
  theoreticalLq?: number | null;
  theoreticalWqMinutes?: number | null;
  isLoading?: boolean;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  data,
  capacityThreshold,
  theoreticalLq,
  theoreticalWqMinutes,
  isLoading = false
}) => {
  const [viewMode, setViewMode] = useState<'queue' | 'wait' | 'flow'>('queue');
  const [timeWindow, setTimeWindow] = useState<'all' | 'first_half' | 'second_half'>('all');

  const filteredData = useMemo(() => {
    if (!data || data.length === 0) return [];
    if (timeWindow === 'all' || data.length < 6) return data;
    const mid = Math.floor(data.length / 2);
    return timeWindow === 'first_half' ? data.slice(0, mid + 1) : data.slice(mid);
  }, [data, timeWindow]);

  if (isLoading && (!data || data.length === 0)) {
    return (
      <div className="panel-card p-6 space-y-4 min-h-[360px] flex flex-col justify-between">
        <div className="h-5 w-52 rounded bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
        <div className="h-[260px] w-full rounded-lg bg-slate-100 dark:bg-white/[0.04] animate-pulse" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="panel-card p-8 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 text-xs min-h-[340px]">
        <span className="font-medium text-slate-700 dark:text-slate-300">No telemetry points recorded yet</span>
        <span className="text-[11px] mt-1">Run the discrete-event simulation to observe trajectory over time.</span>
      </div>
    );
  }

  return (
    <div className="panel-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Queue Performance Telemetry
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discrete-event trajectory vs. steady-state expectation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data.length >= 8 && (
            <div className="segmented-track">
              {(
                [
                  { id: 'all', label: 'Full' },
                  { id: 'first_half', label: '1st Half' },
                  { id: 'second_half', label: '2nd Half' }
                ] as const
              ).map((win) => (
                <button
                  key={win.id}
                  onClick={() => setTimeWindow(win.id)}
                  className={`segmented-item text-[11px] ${timeWindow === win.id ? 'segmented-item-active' : ''}`}
                >
                  {win.label}
                </button>
              ))}
            </div>
          )}

          <div className="segmented-track">
            <button
              onClick={() => setViewMode('queue')}
              className={`segmented-item flex items-center gap-1 ${viewMode === 'queue' ? 'segmented-item-active' : ''}`}
            >
              <span>Queue</span>
              <MathSymbol symbol="L_q" className="text-[11px] opacity-80" />
            </button>
            <button
              onClick={() => setViewMode('wait')}
              className={`segmented-item flex items-center gap-1 ${viewMode === 'wait' ? 'segmented-item-active' : ''}`}
            >
              <span>Wait</span>
              <MathSymbol symbol="W_q" className="text-[11px] opacity-80" />
            </button>
            <button
              onClick={() => setViewMode('flow')}
              className={`segmented-item ${viewMode === 'flow' ? 'segmented-item-active' : ''}`}
            >
              Throughput
            </button>
          </div>
        </div>
      </div>

      <div className="h-[275px] w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filteredData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id="qflowQueueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="qflowWaitFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D97706" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#D97706" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="qflowServiceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.16} />
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" vertical={false} />

            <XAxis
              dataKey="timestamp_minute"
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="m"
              minTickGap={24}
            />
            <YAxis width={40} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />

            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                return (
                  <div className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/[0.1] rounded-lg p-3 shadow-lg text-xs num-tabular">
                    <div className="text-slate-500 dark:text-slate-400 font-medium mb-1.5 pb-1 border-b border-slate-200/60 dark:border-white/[0.08]">
                      Minute {label}
                    </div>
                    <div className="space-y-1">
                      {payload.map((entry: any, index: number) => (
                        <div key={`item-${index}`} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            {entry.name}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {entry.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }}
            />

            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="circle" />

            {viewMode === 'queue' && (
              <>
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="queue_length"
                  name="Waiting in Queue"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#qflowQueueFill)"
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="active_in_service"
                  name="In Service at Counters"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#qflowServiceFill)"
                />
                {theoreticalLq !== null && theoreticalLq !== undefined && (
                  <ReferenceLine
                    y={theoreticalLq}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                    label={{
                      value: `Steady Lq (${theoreticalLq.toFixed(1)})`,
                      position: 'insideTopRight',
                      fill: '#64748B',
                      fontSize: 10
                    }}
                  />
                )}
              </>
            )}

            {viewMode === 'wait' && (
              <>
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="instantaneous_waiting_time"
                  name="Head-of-Line Wait (min)"
                  stroke="#D97706"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#qflowWaitFill)"
                />
                {theoreticalWqMinutes !== null && theoreticalWqMinutes !== undefined && (
                  <ReferenceLine
                    y={theoreticalWqMinutes}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                    label={{
                      value: `Steady Wq (${theoreticalWqMinutes.toFixed(1)}m)`,
                      position: 'insideTopRight',
                      fill: '#64748B',
                      fontSize: 10
                    }}
                  />
                )}
              </>
            )}

            {viewMode === 'flow' && (
              <>
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="cumulative_arrivals"
                  name="Cumulative Arrivals"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#qflowQueueFill)"
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="cumulative_departures"
                  name="Completed Departures"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#qflowServiceFill)"
                />
                {capacityThreshold !== undefined && (
                  <ReferenceLine
                    y={capacityThreshold}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                    label={{
                      value: `1hr Capacity (${capacityThreshold.toFixed(0)})`,
                      position: 'insideTopRight',
                      fill: '#64748B',
                      fontSize: 10
                    }}
                  />
                )}
              </>
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
