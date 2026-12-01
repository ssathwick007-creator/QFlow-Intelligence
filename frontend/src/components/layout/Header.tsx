import React from 'react';
import { NavSection } from './Sidebar';
import { QueueParameters, ScenarioConfig } from '../../types/queue';
import { RotateCcw, Building2, Sun, Moon, Menu, Loader2 } from 'lucide-react';

interface HeaderProps {
  currentSection: NavSection;
  params: QueueParameters;
  onChangeParams: (newParams: QueueParameters) => void;
  presetScenarios: ScenarioConfig[];
  selectedPresetId: string;
  onSelectScenario: (sc: ScenarioConfig) => void;
  onResetToDefault: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onToggleMobile?: () => void;
  isSyncing?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentSection,
  params,
  onChangeParams,
  presetScenarios,
  selectedPresetId,
  onSelectScenario,
  onResetToDefault,
  theme,
  onToggleTheme,
  onToggleMobile,
  isSyncing = false
}) => {
  const sectionMeta: Record<NavSection, { title: string; subtitle: string }> = {
    overview: {
      title: 'Operations Intelligence Overview',
      subtitle: 'Congestion status, waiting expectations, counter capacity, and resource recommendations'
    },
    simulation: {
      title: 'Live Discrete-Event Simulation',
      subtitle: 'Stochastic Poisson arrivals, exponential service channels, and FCFS queue evolution'
    },
    analytics: {
      title: 'M/M/c Queue Analytics Engine',
      subtitle: 'Steady-state probability derivations, Erlang C delay, and Little’s Law verification'
    },
    optimizer: {
      title: 'Dynamic Resource Optimizer',
      subtitle: 'Minimum SLA staffing and economic cost-delay trade-off optimization'
    },
    scenarios: {
      title: 'Scenario Lab',
      subtitle: 'Independent multi-scenario comparison, cloning, and capacity sensitivity'
    },
    math: {
      title: 'Mathematical Model Explorer',
      subtitle: 'Linear capacity systems (Ax ≥ d), Markov birth-death chains, and Erlang theory'
    },
    reports: {
      title: 'Audit Reports & Exports',
      subtitle: 'Executive capacity assessment briefings and structured CSV matrices'
    }
  };

  const meta = sectionMeta[currentSection];

  const handleParamChange = (field: keyof QueueParameters, raw: string, min: number, max: number) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(max, Math.max(min, parsed));
    onChangeParams({ ...params, [field]: field === 'c_servers' ? Math.round(clamped) : clamped });
  };

  const paramInputs = (compact = false) => (
    <div
      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/60 text-xs font-mono num-tabular ${
        compact ? 'w-full justify-between overflow-x-auto' : ''
      }`}
    >
      <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300" title="Arrival rate (customers/hr)">
        <span className="font-semibold">&lambda;</span>
        <input
          type="number"
          min="0.5"
          max="300"
          step="0.5"
          aria-label="Arrival rate lambda"
          value={params.lambda_rate}
          onChange={(e) => handleParamChange('lambda_rate', e.target.value, 0.5, 300)}
          className="w-14 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700/80 rounded-md px-1.5 py-0.5 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
        <span className="text-[11px] text-slate-400">/hr</span>
      </label>

      <span className="w-px h-4 bg-slate-300/70 dark:bg-slate-700" aria-hidden="true" />

      <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300" title="Service rate per counter (customers/hr)">
        <span className="font-semibold">&mu;</span>
        <input
          type="number"
          min="0.5"
          max="200"
          step="0.5"
          aria-label="Service rate mu"
          value={params.mu_rate}
          onChange={(e) => handleParamChange('mu_rate', e.target.value, 0.5, 200)}
          className="w-14 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700/80 rounded-md px-1.5 py-0.5 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
        <span className="text-[11px] text-slate-400">/hr</span>
      </label>

      <span className="w-px h-4 bg-slate-300/70 dark:bg-slate-700" aria-hidden="true" />

      <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300" title="Active counters (c)">
        <span className="font-semibold">c</span>
        <input
          type="number"
          min="1"
          max="50"
          step="1"
          aria-label="Active counters c"
          value={params.c_servers}
          onChange={(e) => handleParamChange('c_servers', e.target.value, 1, 50)}
          className="w-12 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700/80 rounded-md px-1.5 py-0.5 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </label>
    </div>
  );

  return (
    <header className="bg-white/90 dark:bg-[#111C2E]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-20 transition-colors print:hidden">
      <div className="min-h-16 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobile}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162338] border border-slate-200/80 dark:border-slate-700/70 transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                {meta.title}
              </h1>
              {isSyncing && (
                <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin flex-shrink-0" aria-label="Recalculating" />
              )}
            </div>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          {/* Scenario Preset Selector */}
          <div className="relative hidden md:flex items-center">
            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" aria-hidden="true" />
            <select
              aria-label="Select preset scenario"
              className="bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-medium cursor-pointer transition-colors max-w-[195px] truncate"
              value={selectedPresetId}
              onChange={(e) => {
                const selected = presetScenarios.find((s) => s.id === e.target.value);
                if (selected) onSelectScenario(selected);
              }}
            >
              <option value="custom" disabled>
                Custom Parameters
              </option>
              {presetScenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Quick Parameters */}
          <div className="hidden xl:flex">{paramInputs(false)}</div>

          {/* Reset to Baseline */}
          <button
            onClick={onResetToDefault}
            className="p-2 rounded-lg bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            title="Reset to baseline bank scenario"
            aria-label="Reset scenario to baseline"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 hover:border-blue-500/40 transition-colors text-xs font-medium"
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark navy theme'}
            aria-pressed={theme === 'dark'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span className="hidden sm:inline">Navy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact Parameter Strip for Tablet / Mobile (< xl) */}
      <div className="xl:hidden px-4 sm:px-6 pb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="md:hidden w-full sm:w-auto">
          <select
            aria-label="Select preset scenario"
            className="w-full bg-[#F1F5F9] dark:bg-[#162338] border border-slate-200/80 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 text-xs rounded-lg px-2.5 py-1.5 font-medium"
            value={selectedPresetId}
            onChange={(e) => {
              const selected = presetScenarios.find((s) => s.id === e.target.value);
              if (selected) onSelectScenario(selected);
            }}
          >
            <option value="custom" disabled>
              Custom Parameters
            </option>
            {presetScenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 sm:flex-initial">{paramInputs(true)}</div>
      </div>
    </header>
  );
};
