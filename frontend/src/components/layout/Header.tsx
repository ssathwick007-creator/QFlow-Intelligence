import React, { useState } from 'react';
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
      title: 'Operations Overview',
      subtitle: 'Congestion health, wait expectations & staffing guidance'
    },
    simulation: {
      title: 'Live Simulation',
      subtitle: 'Discrete-event Poisson arrivals & FCFS service channels'
    },
    analytics: {
      title: 'Queue Analytics',
      subtitle: 'Steady-state M/M/c derivations & Little’s Law'
    },
    optimizer: {
      title: 'Resource Optimizer',
      subtitle: 'SLA staffing targets & economic cost trade-offs'
    },
    scenarios: {
      title: 'Scenario Lab',
      subtitle: 'Side-by-side comparison of staffing & demand setups'
    },
    math: {
      title: 'Mathematical Model',
      subtitle: 'Capacity matrix (Ax ≥ d) & Markov queueing theory'
    },
    reports: {
      title: 'Reports & Export',
      subtitle: 'Executive capacity audits & CSV matrices'
    }
  };

  const meta = sectionMeta[currentSection];

  const [editing, setEditing] = useState<{ field: keyof QueueParameters; value: string } | null>(null);

  const getDisplayValue = (field: keyof QueueParameters) =>
    editing?.field === field ? editing.value : String(params[field]);

  const handleInputChange = (field: keyof QueueParameters, raw: string, min: number, max: number) => {
    setEditing({ field, value: raw });
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < min) return;
    const clamped = Math.min(max, Math.max(min, field === 'c_servers' ? Math.round(parsed) : parsed));
    if (clamped !== params[field]) {
      onChangeParams({ ...params, [field]: clamped });
    }
  };

  const handleInputBlur = (field: keyof QueueParameters, min: number, max: number) => {
    if (editing?.field === field) {
      const parsed = Number(editing.value);
      if (editing.value.trim() !== '' && Number.isFinite(parsed) && parsed >= min) {
        const clamped = Math.min(max, Math.max(min, field === 'c_servers' ? Math.round(parsed) : parsed));
        if (clamped !== params[field]) {
          onChangeParams({ ...params, [field]: clamped });
        }
      }
      setEditing(null);
    }
  };

  const paramInputs = (compact = false) => (
    <div
      className={`h-8 flex items-center gap-2 px-2.5 rounded-lg bg-[#F1F5F9]/80 dark:bg-[#131D33] border border-slate-200/80 dark:border-white/[0.08] text-xs font-mono num-tabular ${
        compact ? 'w-full justify-between overflow-x-auto' : ''
      }`}
    >
      <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title="Arrival rate (customers/hr)">
        <span className="font-medium">&lambda;</span>
        <input
          type="number"
          min="0.5"
          max="300"
          step="0.5"
          aria-label="Arrival rate lambda"
          value={getDisplayValue('lambda_rate')}
          onChange={(e) => handleInputChange('lambda_rate', e.target.value, 0.5, 300)}
          onBlur={() => handleInputBlur('lambda_rate', 0.5, 300)}
          className="w-12 h-6 bg-white dark:bg-[#090E1A] border border-slate-200/80 dark:border-white/[0.1] rounded px-1 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:border-blue-500"
        />
        <span className="text-[10px] text-slate-400">/hr</span>
      </label>

      <span className="w-px h-3.5 bg-slate-300/70 dark:bg-white/[0.08]" aria-hidden="true" />

      <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title="Service rate per counter (customers/hr)">
        <span className="font-medium">&mu;</span>
        <input
          type="number"
          min="0.5"
          max="200"
          step="0.5"
          aria-label="Service rate mu"
          value={getDisplayValue('mu_rate')}
          onChange={(e) => handleInputChange('mu_rate', e.target.value, 0.5, 200)}
          onBlur={() => handleInputBlur('mu_rate', 0.5, 200)}
          className="w-12 h-6 bg-white dark:bg-[#090E1A] border border-slate-200/80 dark:border-white/[0.1] rounded px-1 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:border-blue-500"
        />
        <span className="text-[10px] text-slate-400">/hr</span>
      </label>

      <span className="w-px h-3.5 bg-slate-300/70 dark:bg-white/[0.08]" aria-hidden="true" />

      <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title="Active counters (c)">
        <span className="font-medium">c</span>
        <input
          type="number"
          min="1"
          max="50"
          step="1"
          aria-label="Active counters c"
          value={getDisplayValue('c_servers')}
          onChange={(e) => handleInputChange('c_servers', e.target.value, 1, 50)}
          onBlur={() => handleInputBlur('c_servers', 1, 50)}
          className="w-10 h-6 bg-white dark:bg-[#090E1A] border border-slate-200/80 dark:border-white/[0.1] rounded px-1 text-slate-900 dark:text-slate-100 font-semibold text-center focus:outline-none focus:border-blue-500"
        />
      </label>
    </div>
  );

  return (
    <header className="bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-md border-b border-slate-200/70 dark:border-white/[0.07] sticky top-0 z-20 transition-colors print:hidden">
      <div className="min-h-[4rem] px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobile}
            className="lg:hidden h-8 w-8 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] transition-colors flex-shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50 truncate">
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

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Scenario Preset Selector */}
          <div className="relative hidden md:flex items-center">
            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" aria-hidden="true" />
            <select
              aria-label="Select preset scenario"
              className="h-8 bg-[#F1F5F9]/80 dark:bg-[#131D33] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 text-xs rounded-lg pl-8 pr-6 focus:outline-none focus:border-blue-500 font-medium cursor-pointer transition-colors w-[275px]"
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

          <div className="hidden xl:flex">{paramInputs(false)}</div>

          <button
            onClick={onResetToDefault}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-[#F1F5F9]/80 dark:bg-[#131D33] border border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            title="Reset to baseline bank scenario"
            aria-label="Reset scenario to baseline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onToggleTheme}
            className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg bg-[#F1F5F9]/80 dark:bg-[#131D33] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-white/[0.16] transition-colors text-xs font-medium"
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

      {/* Tablet / Mobile Compact Bar */}
      <div className="xl:hidden px-4 sm:px-6 pb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="md:hidden w-full sm:w-auto">
          <select
            aria-label="Select preset scenario"
            className="w-full h-8 bg-[#F1F5F9]/80 dark:bg-[#131D33] border border-slate-200/80 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 text-xs rounded-lg px-2.5 font-medium"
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
