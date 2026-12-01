import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { SimulationConfig, SimulationResult, QueueParameters } from '../types/queue';
import { QueueVisualizer, VisualCustomer, VisualCounter } from '../components/simulation/QueueVisualizer';
import { SimulationControls } from '../components/simulation/SimulationControls';
import { PerformanceChart } from '../components/charts/PerformanceChart';
import { MathSymbol } from '../components/common/MathSymbol';
import { api } from '../services/api';
import { calculateLocalMMC, createSeededRng } from '../utils/math';
import { RefreshCw, Table, AlertCircle } from 'lucide-react';

interface LiveSimulationProps {
  globalParams: QueueParameters;
  onChangeGlobalParams: (params: QueueParameters) => void;
  batchResult: SimulationResult | null;
  onSimulationUpdated?: (result: SimulationResult) => void;
}

export const LiveSimulation: React.FC<LiveSimulationProps> = ({
  globalParams,
  onChangeGlobalParams,
  batchResult: externalBatchResult,
  onSimulationUpdated
}) => {
  const [simSettings, setSimSettings] = useState({
    duration_minutes: 60.0,
    seed: 42,
    poisson_arrivals: true,
    exponential_service: true
  });

  const config: SimulationConfig = useMemo(
    () => ({
      lambda_rate: globalParams.lambda_rate,
      mu_rate: globalParams.mu_rate,
      c_servers: globalParams.c_servers,
      ...simSettings
    }),
    [globalParams.lambda_rate, globalParams.mu_rate, globalParams.c_servers, simSettings]
  );

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(2);

  const makeEmptyCounter = (id: number): VisualCounter => ({
    id,
    isBusy: false,
    activeCustomer: null,
    serviceProgressPercent: 0,
    serviceTotalSec: 0,
    timeRemainingSec: 0,
    totalServed: 0,
    utilizationPct: 0
  });

  const [simulationClockMin, setSimulationClockMin] = useState<number>(0);
  const [queue, setQueue] = useState<VisualCustomer[]>([]);
  const [counters, setCounters] = useState<VisualCounter[]>(() =>
    Array.from({ length: globalParams.c_servers }, (_, i) => makeEmptyCounter(i + 1))
  );
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [liveAvgWaitMin, setLiveAvgWaitMin] = useState<number>(0);
  const [liveTimeSeries, setLiveTimeSeries] = useState<any[]>([]);

  const [localBatchResult, setLocalBatchResult] = useState<SimulationResult | null>(externalBatchResult);
  const [isComputingBatch, setIsComputingBatch] = useState<boolean>(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  const batchResult = localBatchResult ?? externalBatchResult;

  const handleConfigChange = (nextConfig: SimulationConfig) => {
    setSimSettings({
      duration_minutes: nextConfig.duration_minutes,
      seed: nextConfig.seed ?? 42,
      poisson_arrivals: nextConfig.poisson_arrivals,
      exponential_service: nextConfig.exponential_service
    });
    if (
      nextConfig.lambda_rate !== globalParams.lambda_rate ||
      nextConfig.mu_rate !== globalParams.mu_rate ||
      nextConfig.c_servers !== globalParams.c_servers
    ) {
      onChangeGlobalParams({
        lambda_rate: nextConfig.lambda_rate,
        mu_rate: nextConfig.mu_rate,
        c_servers: nextConfig.c_servers
      });
    }
  };

  const makeInitialState = (cfg: SimulationConfig) => {
    const rng = createSeededRng(cfg.seed ?? 42);
    const firstInterSec =
      (3600.0 / Math.max(0.1, cfg.lambda_rate)) *
      (cfg.poisson_arrivals ? -Math.log(Math.max(1e-7, rng())) : 1.0);
    return {
      seed: cfg.seed ?? 42,
      rng,
      clockMin: 0,
      queue: [] as VisualCustomer[],
      counters: Array.from({ length: cfg.c_servers }, (_, i) => makeEmptyCounter(i + 1)),
      completedCount: 0,
      nextCustomerId: 1,
      waitTimeSumMin: 0,
      waitSampleCount: 0,
      nextArrivalRemainingSec: firstInterSec,
      timeSeries: [
        {
          timestamp_minute: 0,
          queue_length: 0,
          active_in_service: 0,
          total_in_system: 0,
          cumulative_arrivals: 0,
          cumulative_departures: 0,
          instantaneous_waiting_time: 0
        }
      ] as any[],
      lastSampleClockMin: 0
    };
  };

  const simState = useRef(makeInitialState(config));

  const syncCountersLength = (list: VisualCounter[], count: number): VisualCounter[] =>
    Array.from({ length: count }, (_, i) => list[i] ?? makeEmptyCounter(i + 1));

  const executeSimulationStep = useCallback(
    (dtSec: number) => {
      const state = simState.current;
      if (state.clockMin === 0 && state.seed !== (config.seed ?? 42)) {
        state.seed = config.seed ?? 42;
        state.rng = createSeededRng(state.seed);
      }
      state.counters = syncCountersLength(state.counters, config.c_servers);
      if (state.clockMin >= config.duration_minutes) {
        setIsRunning(false);
        return;
      }

      const remainingMin = config.duration_minutes - state.clockMin;
      const effectiveDtMin = Math.min(dtSec / 60.0, remainingMin);
      const effectiveDtSec = effectiveDtMin * 60.0;
      state.clockMin += effectiveDtMin;

      const sampleServiceSec = () => {
        const meanServSec = 3600.0 / Math.max(0.1, config.mu_rate);
        if (!config.exponential_service) return meanServSec;
        return Math.max(1.5, -Math.log(Math.max(1e-7, state.rng())) * meanServSec);
      };

      // 1. Advance waiting times
      state.queue = state.queue.map((cust) => ({
        ...cust,
        waitTime: cust.waitTime + effectiveDtMin
      }));

      // 2. Process Arrivals (supports multiple arrivals per high-speed tick)
      state.nextArrivalRemainingSec -= effectiveDtSec;
      let arrivalGuard = 0;
      while (state.nextArrivalRemainingSec <= 0 && arrivalGuard < 20) {
        arrivalGuard++;
        const newCust: VisualCustomer = {
          id: state.nextCustomerId++,
          arrivalTime: state.clockMin,
          waitTime: 0
        };

        const meanInterSec = 3600.0 / Math.max(0.1, config.lambda_rate);
        const nextInter = config.poisson_arrivals
          ? -Math.log(Math.max(1e-7, state.rng())) * meanInterSec
          : meanInterSec;
        state.nextArrivalRemainingSec += nextInter;

        const idleCounter = state.counters.find((c) => !c.isBusy);
        if (idleCounter) {
          const servSec = sampleServiceSec();
          state.waitSampleCount += 1; // 0 wait time recorded
          idleCounter.isBusy = true;
          idleCounter.activeCustomer = newCust;
          idleCounter.serviceTotalSec = servSec;
          idleCounter.timeRemainingSec = servSec;
          idleCounter.serviceProgressPercent = 0;
          idleCounter.utilizationPct = Math.min(100, idleCounter.utilizationPct * 0.94 + 6.0);
        } else {
          state.queue.push(newCust);
        }
      }

      // 3. Process Counters & Departures
      state.counters = state.counters.map((cnt) => {
        if (cnt.isBusy && cnt.activeCustomer) {
          const remSec = cnt.timeRemainingSec - effectiveDtSec;
          if (remSec <= 0) {
            state.completedCount++;
            const updatedServed = cnt.totalServed + 1;

            if (state.queue.length > 0) {
              const nextCust = state.queue.shift()!;
              state.waitTimeSumMin += nextCust.waitTime;
              state.waitSampleCount += 1;
              const servSec = sampleServiceSec();

              return {
                ...cnt,
                isBusy: true,
                activeCustomer: nextCust,
                serviceTotalSec: servSec,
                timeRemainingSec: servSec,
                serviceProgressPercent: 0,
                totalServed: updatedServed,
                utilizationPct: Math.min(100, cnt.utilizationPct * 0.94 + 6.0)
              };
            }
            return {
              ...cnt,
              isBusy: false,
              activeCustomer: null,
              serviceTotalSec: 0,
              timeRemainingSec: 0,
              serviceProgressPercent: 0,
              totalServed: updatedServed,
              utilizationPct: Math.max(0, cnt.utilizationPct * 0.97)
            };
          }
          const total = Math.max(1, cnt.serviceTotalSec);
          const progress = Math.max(0, Math.min(100, ((total - remSec) / total) * 100));
          return {
            ...cnt,
            timeRemainingSec: remSec,
            serviceProgressPercent: progress,
            utilizationPct: Math.min(100, cnt.utilizationPct * 0.99 + 1.0)
          };
        }

        if (state.queue.length > 0) {
          const nextCust = state.queue.shift()!;
          state.waitTimeSumMin += nextCust.waitTime;
          state.waitSampleCount += 1;
          const servSec = sampleServiceSec();

          return {
            ...cnt,
            isBusy: true,
            activeCustomer: nextCust,
            serviceTotalSec: servSec,
            timeRemainingSec: servSec,
            serviceProgressPercent: 0,
            utilizationPct: Math.min(100, cnt.utilizationPct * 0.94 + 6.0)
          };
        }
        return {
          ...cnt,
          utilizationPct: Math.max(0, cnt.utilizationPct * 0.97)
        };
      });

      // 4. Time series sample every 0.25 simulation min
      if (state.clockMin - state.lastSampleClockMin >= 0.25 || state.clockMin >= config.duration_minutes) {
        state.lastSampleClockMin = state.clockMin;
        const inService = state.counters.filter((c) => c.isBusy).length;
        state.timeSeries.push({
          timestamp_minute: Number(state.clockMin.toFixed(1)),
          queue_length: state.queue.length,
          active_in_service: inService,
          total_in_system: state.queue.length + inService,
          cumulative_arrivals: state.nextCustomerId - 1,
          cumulative_departures: state.completedCount,
          instantaneous_waiting_time: state.queue.length > 0 ? Number(state.queue[0].waitTime.toFixed(1)) : 0
        });
        if (state.timeSeries.length > 100) state.timeSeries.shift();
      }

      if (state.clockMin >= config.duration_minutes) {
        setIsRunning(false);
      }

      setSimulationClockMin(state.clockMin);
      setQueue([...state.queue]);
      setCounters([...state.counters]);
      setCompletedCount(state.completedCount);
      setLiveAvgWaitMin(state.waitSampleCount > 0 ? state.waitTimeSumMin / state.waitSampleCount : 0);
      setLiveTimeSeries([...state.timeSeries]);
    },
    [config.c_servers, config.lambda_rate, config.mu_rate, config.poisson_arrivals, config.exponential_service, config.duration_minutes, config.seed]
  );

  useEffect(() => {
    if (!isRunning) return;
    const realIntervalMs = 80;
    const timer = setInterval(() => {
      const dtSimulationSec = (realIntervalMs / 1000) * 4.0 * speed;
      executeSimulationStep(dtSimulationSec);
    }, realIntervalMs);
    return () => clearInterval(timer);
  }, [isRunning, speed, executeSimulationStep]);

  const handleStepForward = () => {
    executeSimulationStep(30.0);
  };

  const handleReset = () => {
    setIsRunning(false);
    const fresh = makeInitialState(config);
    simState.current = fresh;
    setSimulationClockMin(0);
    setQueue([]);
    setCompletedCount(0);
    setLiveAvgWaitMin(0);
    setLiveTimeSeries([...fresh.timeSeries]);
    setCounters([...fresh.counters]);
  };

  const handleRunFullBatch = useCallback(async () => {
    setIsComputingBatch(true);
    setBatchError(null);
    try {
      const res = await api.runSimulation(config);
      setLocalBatchResult(res);
      if (onSimulationUpdated) {
        onSimulationUpdated(res);
      }
    } catch (err) {
      setBatchError((err as Error).message || 'Failed to execute backend DES benchmark.');
    } finally {
      setIsComputingBatch(false);
    }
  }, [config, onSimulationUpdated]);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleRunFullBatch();
    }, 180);
    return () => clearTimeout(timer);
  }, [handleRunFullBatch]);

  const displayedCounters = syncCountersLength(counters, config.c_servers);

  const theoretical = calculateLocalMMC({
    lambda_rate: config.lambda_rate,
    mu_rate: config.mu_rate,
    c_servers: config.c_servers
  });

  const isCompleted = simulationClockMin >= config.duration_minutes;
  const isPausedMidRun = !isRunning && simulationClockMin > 0 && !isCompleted;

  return (
    <div className="space-y-6">
      <SimulationControls
        config={config}
        onChangeConfig={handleConfigChange}
        isRunning={isRunning}
        isPausedMidRun={isPausedMidRun}
        isCompleted={isCompleted}
        onTogglePlay={() => setIsRunning(!isRunning)}
        onStepForward={handleStepForward}
        onReset={handleReset}
        speed={speed}
        onChangeSpeed={setSpeed}
      />

      <QueueVisualizer
        queue={queue}
        counters={displayedCounters}
        completedCount={completedCount}
        liveAvgWaitMin={liveAvgWaitMin}
        simulationClockMin={simulationClockMin}
        durationMinutes={config.duration_minutes}
        isRunning={isRunning}
        isCompleted={isCompleted}
        speed={speed}
      />

      {batchError && (
        <div className="panel-card p-4 border-rose-300 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Backend DES Benchmark Error: {batchError}</span>
          </div>
          <button
            onClick={handleRunFullBatch}
            className="px-3 py-1 rounded-md bg-rose-600 text-white font-medium hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Telemetry & Empirical Convergence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <PerformanceChart
            data={simulationClockMin > 0 ? liveTimeSeries : batchResult?.time_series ?? []}
            capacityThreshold={theoretical.total_capacity}
            theoreticalLq={theoretical.lq}
            theoreticalWqMinutes={theoretical.wq_minutes}
            isLoading={isComputingBatch}
          />
        </div>

        <div className="lg:col-span-4 panel-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h3 className="text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Theoretical vs. Simulated DES
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {config.duration_minutes}-min Monte Carlo DES benchmark
              </p>
            </div>
            <button
              onClick={handleRunFullBatch}
              disabled={isComputingBatch}
              className="btn-secondary h-8 w-8 px-0 text-blue-600 dark:text-blue-400 disabled:opacity-50"
              title="Re-run backend DES benchmark"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isComputingBatch ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="panel-well overflow-hidden divide-y divide-slate-200/70 dark:divide-white/[0.06] font-mono text-xs num-tabular">
            <div className="p-3.5 space-y-1.5">
              <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                Avg Waiting Time (<MathSymbol symbol="W_q" />)
              </span>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Analytical M/M/c</span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {theoretical.wq_minutes !== null ? `${theoretical.wq_minutes.toFixed(2)} min` : 'Unstable'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Backend DES</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {batchResult ? `${batchResult.simulated_avg_waiting_time_minutes.toFixed(2)} min` : 'Computing...'}
                </span>
              </div>
            </div>

            <div className="p-3.5 space-y-1.5">
              <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                Average Queue Length (<MathSymbol symbol="L_q" />)
              </span>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Analytical M/M/c</span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {theoretical.lq !== null ? `${theoretical.lq.toFixed(2)} cust` : 'Unbounded'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Backend DES</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {batchResult ? `${batchResult.simulated_avg_queue_length.toFixed(2)} cust` : 'Computing...'}
                </span>
              </div>
            </div>

            <div className="p-3.5 space-y-1.5">
              <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                Utilization (<MathSymbol symbol="\rho" />)
              </span>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Analytical M/M/c</span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {theoretical.traffic_intensity_percent.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Backend DES</span>
                <span className="text-teal-700 dark:text-teal-300 font-semibold">
                  {batchResult ? `${batchResult.simulated_overall_utilization_percent.toFixed(1)}%` : 'Computing...'}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Finite-horizon simulations naturally fluctuate around steady-state expectations due to stochastic variance and initial empty-system transient warm-up.
          </p>
        </div>
      </div>

      {/* Discrete Event Audit Trail */}
      {batchResult && batchResult.recent_events.length > 0 && (
        <div className="panel-card p-5 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Table className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Discrete-Event Customer Log (Recent Completed)
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 num-tabular">
              Arrived: {batchResult.total_customers_arrived} &bull; Served: {batchResult.total_customers_served}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono num-tabular">
              <thead className="bg-slate-50/90 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3 rounded-tl-lg">Customer</th>
                  <th className="py-2.5 px-3">Arrival</th>
                  <th className="py-2.5 px-3">Service Start</th>
                  <th className="py-2.5 px-3">Wait Time</th>
                  <th className="py-2.5 px-3">Service Dur.</th>
                  <th className="py-2.5 px-3">Departure</th>
                  <th className="py-2.5 px-3 rounded-tr-lg">Counter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {batchResult.recent_events.slice(0, 10).map((ev) => (
                  <tr key={ev.customer_id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-2.5 px-3 text-blue-600 dark:text-blue-300 font-semibold">#{ev.customer_id}</td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ev.arrival_time.toFixed(2)}m</td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ev.service_start_time.toFixed(2)}m</td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        ev.waiting_time > 5 ? 'text-amber-600 dark:text-amber-400' : 'text-teal-700 dark:text-teal-300'
                      }`}
                    >
                      {ev.waiting_time.toFixed(2)}m
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ev.service_duration.toFixed(2)}m</td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ev.service_completion_time.toFixed(2)}m</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">Counter {ev.assigned_counter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
