import React from 'react';
import { Users, Clock, ArrowRight, UserCheck } from 'lucide-react';

export interface VisualCustomer {
  id: number;
  arrivalTime: number;
  waitTime: number;
}

export interface VisualCounter {
  id: number;
  isBusy: boolean;
  activeCustomer: VisualCustomer | null;
  serviceProgressPercent: number;
  serviceTotalSec: number;
  timeRemainingSec: number;
  totalServed: number;
  utilizationPct: number;
}

interface QueueVisualizerProps {
  queue: VisualCustomer[];
  counters: VisualCounter[];
  completedCount: number;
  liveAvgWaitMin: number;
  simulationClockMin: number;
  durationMinutes: number;
  isRunning: boolean;
  isCompleted: boolean;
  speed: number;
}

export const QueueVisualizer: React.FC<QueueVisualizerProps> = ({
  queue,
  counters,
  completedCount,
  liveAvgWaitMin,
  simulationClockMin,
  durationMinutes,
  isRunning,
  isCompleted,
  speed
}) => {
  const mins = Math.floor(simulationClockMin);
  const secs = Math.floor((simulationClockMin % 1) * 60);

  return (
    <div className="panel-card p-5 sm:p-6 space-y-5">
      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F1F5F9] dark:bg-[#162338] text-xs font-mono">
            <span
              className={`w-2 h-2 rounded-full ${
                isCompleted ? 'bg-teal-500' : isRunning ? 'bg-teal-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {isCompleted ? 'Horizon Reached' : isRunning ? `Active (${speed}x)` : 'Paused'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700 dark:text-slate-300 num-tabular">
            <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>
              {mins}m {String(secs).padStart(2, '0')}s <span className="text-slate-400">/ {durationMinutes}m</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono num-tabular">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
            <Users className="w-3.5 h-3.5" />
            Queue: <strong>{queue.length}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300">
            <UserCheck className="w-3.5 h-3.5" />
            Served: <strong>{completedCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F1F5F9] dark:bg-[#162338] text-slate-700 dark:text-slate-300">
            Live Avg Wait: <strong>{liveAvgWaitMin.toFixed(2)}m</strong>
          </span>
        </div>
      </div>

      {/* Arena: Queue + Counters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch min-h-[290px]">
        {/* Waiting Line */}
        <div className="lg:col-span-4 panel-well p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                FCFS Waiting Queue ({queue.length})
              </span>
              <span className="text-[11px] font-mono text-slate-400">Next &rarr;</span>
            </div>

            {queue.length === 0 ? (
              <div className="h-44 border border-dashed border-slate-300/80 dark:border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 text-xs text-center px-4">
                <span className="font-medium text-slate-700 dark:text-slate-300">No waiting backlog</span>
                <span className="text-[11px] text-slate-400 mt-1">
                  Arriving customers move directly to open counters
                </span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto overscroll-contain pr-1">
                {queue.slice(0, 16).map((cust, idx) => {
                  const isLongWait = cust.waitTime > 4.0;
                  return (
                    <div
                      key={cust.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-white dark:bg-[#111C2E] border border-slate-200/70 dark:border-slate-800 text-xs font-mono num-tabular"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-[10px] flex items-center justify-center font-semibold">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="font-medium text-slate-800 dark:text-slate-100">Cust #{cust.id}</span>
                          <span className="text-[10px] text-slate-400 ml-1.5">@{cust.arrivalTime.toFixed(1)}m</span>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          isLongWait
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {cust.waitTime.toFixed(1)}m
                      </span>
                    </div>
                  );
                })}
                {queue.length > 16 && (
                  <div className="text-center text-[11px] text-slate-500 font-mono py-1">
                    + {queue.length - 16} additional queued
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <span>First-Come, First-Served Discipline</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* Service Counters */}
        <div className="lg:col-span-8 panel-well p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              Service Counters ({counters.length})
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Parallel Channels</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {counters.map((counter) => (
              <div
                key={counter.id}
                className={`p-3.5 rounded-lg border transition-colors ${
                  counter.isBusy
                    ? 'bg-white dark:bg-[#111C2E] border-blue-300/80 dark:border-blue-700/60'
                    : 'bg-white/70 dark:bg-[#111C2E]/60 border-slate-200/70 dark:border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 font-mono">
                      Counter {counter.id}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-medium ${
                        counter.isBusy
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {counter.isBusy ? 'Active' : 'Idle'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 num-tabular">
                    {counter.utilizationPct.toFixed(0)}%
                  </span>
                </div>

                {counter.isBusy && counter.activeCustomer ? (
                  <div className="space-y-2 mt-2 num-tabular">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-800 dark:text-slate-100 font-medium">
                        Cust #{counter.activeCustomer.id}
                      </span>
                      <span className="text-blue-600 dark:text-blue-400 text-[11px]">
                        {Math.max(0, counter.timeRemainingSec).toFixed(0)}s left
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 dark:bg-[#0B1220] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-blue-600 dark:bg-cyan-400 h-full rounded-full transition-all duration-100"
                        style={{ width: `${Math.min(100, Math.max(2, counter.serviceProgressPercent))}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>Served: {counter.totalServed}</span>
                      <span>{counter.serviceProgressPercent.toFixed(0)}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-14 flex flex-col items-center justify-center text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-md mt-2">
                    <span>Available</span>
                    <span className="text-[10px] font-mono">Served: {counter.totalServed}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
