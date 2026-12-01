import React from 'react';
import { Play, Pause, RotateCcw, StepForward, FastForward, Clock } from 'lucide-react';
import { SimulationConfig } from '../../types/queue';

interface SimulationControlsProps {
  config: SimulationConfig;
  onChangeConfig: (newConfig: SimulationConfig) => void;
  isRunning: boolean;
  isPausedMidRun: boolean;
  isCompleted: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
  speed: number;
  onChangeSpeed: (newSpeed: number) => void;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  config,
  onChangeConfig,
  isRunning,
  isPausedMidRun,
  isCompleted,
  onTogglePlay,
  onStepForward,
  onReset,
  speed,
  onChangeSpeed
}) => {
  return (
    <div className="panel-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onTogglePlay}
            disabled={isCompleted}
            className={`h-9 inline-flex items-center gap-2 px-4 rounded-lg font-medium text-xs transition-all active:scale-[0.985] disabled:opacity-50 ${
              isRunning
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isCompleted ? 'Completed' : isPausedMidRun ? 'Resume' : 'Start Simulation'}</span>
              </>
            )}
          </button>

          <button
            onClick={onStepForward}
            disabled={isRunning || isCompleted}
            className="btn-secondary"
            title="Advance clock by 30 simulation seconds"
          >
            <StepForward className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Step (30s)</span>
          </button>

          <button
            onClick={onReset}
            className="btn-secondary"
            title="Reset simulation clock, queue, and PRNG state"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <FastForward className="w-3.5 h-3.5 text-slate-400" /> Speed
          </span>
          <div className="segmented-track font-mono num-tabular">
            {[1, 2, 5, 10].map((s) => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                className={`segmented-item text-xs ${speed === s ? 'segmented-item-active' : ''}`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Unified Parameter Sliders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-2">
          <div className="flex justify-between text-xs num-tabular">
            <span className="text-slate-700 dark:text-slate-200 font-medium">Arrival Rate (&lambda;)</span>
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{config.lambda_rate} /hr</span>
          </div>
          <input
            type="range"
            min="1"
            max="120"
            step="1"
            aria-label="Simulation arrival rate lambda"
            value={config.lambda_rate}
            onChange={(e) => onChangeConfig({ ...config, lambda_rate: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono">
            <span>1/hr</span>
            <span>Mean gap: {(60 / config.lambda_rate).toFixed(1)}m</span>
            <span>120/hr</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs num-tabular">
            <span className="text-slate-700 dark:text-slate-200 font-medium">Service Rate (&mu;)</span>
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{config.mu_rate} /hr</span>
          </div>
          <input
            type="range"
            min="1"
            max="60"
            step="1"
            aria-label="Simulation service rate mu"
            value={config.mu_rate}
            onChange={(e) => onChangeConfig({ ...config, mu_rate: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono">
            <span>1/hr</span>
            <span>Mean serv: {(60 / config.mu_rate).toFixed(1)}m</span>
            <span>60/hr</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs num-tabular">
            <span className="text-slate-700 dark:text-slate-200 font-medium">Active Counters (c)</span>
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{config.c_servers} channels</span>
          </div>
          <input
            type="range"
            min="1"
            max="12"
            step="1"
            aria-label="Simulation active counters c"
            value={config.c_servers}
            onChange={(e) => onChangeConfig({ ...config, c_servers: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono">
            <span>1</span>
            <span>Capacity: {config.c_servers * config.mu_rate}/hr</span>
            <span>12</span>
          </div>
        </div>
      </div>

      {/* Assumptions, Horizon & Seed */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] text-xs">
        <div className="flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 select-none">
            <input
              type="checkbox"
              checked={config.poisson_arrivals}
              onChange={(e) => onChangeConfig({ ...config, poisson_arrivals: e.target.checked })}
              className="accent-blue-600 w-3.5 h-3.5 rounded"
            />
            <span>Poisson Arrivals</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 select-none">
            <input
              type="checkbox"
              checked={config.exponential_service}
              onChange={(e) => onChangeConfig({ ...config, exponential_service: e.target.checked })}
              className="accent-blue-600 w-3.5 h-3.5 rounded"
            />
            <span>Exponential Service</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs num-tabular">
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-sans">Duration</span>
            <select
              value={config.duration_minutes}
              onChange={(e) => onChangeConfig({ ...config, duration_minutes: Number(e.target.value) })}
              className="field-input h-8 px-2 text-xs font-mono"
            >
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
              <option value={120}>120 min</option>
              <option value={240}>240 min</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-sans">Seed</span>
            <input
              type="number"
              min="1"
              max="99999"
              value={config.seed ?? 42}
              onChange={(e) => onChangeConfig({ ...config, seed: Math.max(1, Number(e.target.value) || 42) })}
              className="field-input h-8 w-16 px-2 text-center font-mono"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
