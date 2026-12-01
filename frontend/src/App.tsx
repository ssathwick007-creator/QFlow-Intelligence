import React, { useState, useEffect } from 'react';
import { Sidebar, NavSection } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Overview } from './pages/Overview';
import { LiveSimulation } from './pages/LiveSimulation';
import { QueueAnalytics } from './pages/QueueAnalytics';
import { ResourceOptimizer } from './pages/ResourceOptimizer';
import { ScenarioLab } from './pages/ScenarioLab';
import { MathExplorer } from './pages/MathExplorer';
import { Reports } from './pages/Reports';
import {
  QueueParameters,
  QueueMetrics,
  OptimizerResult,
  OptimizerConstraints,
  ScenarioConfig,
  SimulationResult
} from './types/queue';
import { api } from './services/api';
import { calculateLocalMMC } from './utils/math';

export function App() {
  const [currentSection, setCurrentSection] = useState<NavSection>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('qflow_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    localStorage.setItem('qflow_theme', theme);
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  };

  // Single Source of Truth for Global Queue Parameters
  const [params, setParams] = useState<QueueParameters>({
    lambda_rate: 24.0,
    mu_rate: 10.0,
    c_servers: 3
  });

  const [currentScenarioName, setCurrentScenarioName] = useState<string>(
    'Metropolitan Bank - Morning Peak'
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>('scenario-baseline');

  const [presetScenarios, setPresetScenarios] = useState<ScenarioConfig[]>([]);
  const [metrics, setMetrics] = useState<QueueMetrics>(() => calculateLocalMMC(params));
  const [insights, setInsights] = useState<string[]>([]);
  const [optimizerResult, setOptimizerResult] = useState<OptimizerResult | null>(null);
  const [batchSimulation, setBatchSimulation] = useState<SimulationResult | null>(null);

  const [optimizerConstraints, setOptimizerConstraints] = useState<OptimizerConstraints>({
    target_max_wait_time_minutes: 5.0,
    max_acceptable_utilization_percent: 85.0,
    min_servers: 1,
    max_servers: 12,
    cost_per_counter_hour: 30.0,
    cost_per_customer_wait_hour: 40.0,
    mode: 'MIN_RESOURCE'
  });

  // Periodic Backend Health Check
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/health');
        setIsBackendConnected(res.ok);
      } catch {
        setIsBackendConnected(false);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 12000);
    return () => clearInterval(interval);
  }, []);

  // Load Preset Scenarios
  useEffect(() => {
    api.getPresetScenarios().then(setPresetScenarios).catch(console.error);
  }, []);

  // Debounced Unified Analytical & Optimization Sync
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const [insRes, optRes] = await Promise.all([
          api.getInsights(params, controller.signal),
          api.optimizeResources(
            {
              lambda_rate: params.lambda_rate,
              mu_rate: params.mu_rate,
              current_counters: params.c_servers,
              constraints: optimizerConstraints
            },
            controller.signal
          )
        ]);
        setMetrics(insRes.metrics);
        setInsights(insRes.insights);
        setOptimizerResult(optRes);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSyncError((err as Error).message || 'Unable to synchronize analytical metrics.');
          setMetrics(calculateLocalMMC(params));
        }
      } finally {
        if (!controller.signal.aborted) setIsSyncing(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params, optimizerConstraints]);

  // Debounced 60-min DES Telemetry Sync for Overview & Counter Distribution
  // Skipped when already inside LiveSimulation tab, which manages its own duration/seed DES calls
  useEffect(() => {
    if (currentSection === 'simulation') return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const sim = await api.runSimulation(
          {
            lambda_rate: params.lambda_rate,
            mu_rate: params.mu_rate,
            c_servers: params.c_servers,
            duration_minutes: 60.0,
            seed: 42,
            poisson_arrivals: true,
            exponential_service: true
          },
          controller.signal
        );
        setBatchSimulation(sim);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setBatchSimulation(null);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params.lambda_rate, params.mu_rate, params.c_servers, currentSection]);

  const handleManualParamsChange = (next: QueueParameters) => {
    setParams(next);
    setSelectedPresetId('custom');
  };

  const handleSelectScenario = (sc: ScenarioConfig) => {
    setCurrentScenarioName(sc.name);
    setSelectedPresetId(sc.id);
    setParams({
      lambda_rate: sc.lambda_rate,
      mu_rate: sc.mu_rate,
      c_servers: sc.c_servers
    });
  };

  const handleResetToDefault = () => {
    setCurrentScenarioName('Metropolitan Bank - Morning Peak');
    setSelectedPresetId('scenario-baseline');
    setParams({
      lambda_rate: 24.0,
      mu_rate: 10.0,
      c_servers: 3
    });
  };

  const handleApplyRecommendedCounters = (recommended: number) => {
    setParams((prev) => ({ ...prev, c_servers: recommended }));
    setSelectedPresetId('custom');
    setCurrentScenarioName((prev) => {
      const base = prev.replace(/\s*\(\d+c\)$/, '');
      return `${base} (${recommended}c)`;
    });
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#090E1A] text-slate-900 dark:text-slate-100 font-sans transition-colors">
      <Sidebar
        currentSection={currentSection}
        onSelectSection={(sec) => {
          setCurrentSection(sec);
          setIsMobileOpen(false);
        }}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isBackendConnected={isBackendConnected}
        currentScenarioName={currentScenarioName}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          currentSection={currentSection}
          params={params}
          onChangeParams={handleManualParamsChange}
          presetScenarios={presetScenarios}
          selectedPresetId={selectedPresetId}
          onSelectScenario={handleSelectScenario}
          onResetToDefault={handleResetToDefault}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleMobile={() => setIsMobileOpen((prev) => !prev)}
          isSyncing={isSyncing}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto space-y-6">
          {syncError && (
            <div className="panel-card p-3.5 border-rose-300 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
              {syncError}
            </div>
          )}

          {currentSection === 'overview' && (
            <Overview
              metrics={metrics}
              batchSimulation={batchSimulation}
              optimizerResult={optimizerResult}
              insights={insights}
              isLoading={isSyncing}
              onApplyRecommendation={handleApplyRecommendedCounters}
              onNavigateToOptimizer={() => setCurrentSection('optimizer')}
              onNavigateToSimulation={() => setCurrentSection('simulation')}
            />
          )}

          {currentSection === 'simulation' && (
            <LiveSimulation
              globalParams={params}
              onChangeGlobalParams={handleManualParamsChange}
              batchResult={batchSimulation}
              onSimulationUpdated={(res) => setBatchSimulation(res)}
            />
          )}

          {currentSection === 'analytics' && (
            <QueueAnalytics
              params={params}
              onChangeParams={handleManualParamsChange}
              metrics={metrics}
              onApplyMinCounters={handleApplyRecommendedCounters}
            />
          )}

          {currentSection === 'optimizer' && (
            <ResourceOptimizer
              params={params}
              onChangeParams={handleManualParamsChange}
              optimizerInput={{
                lambda_rate: params.lambda_rate,
                mu_rate: params.mu_rate,
                current_counters: params.c_servers,
                constraints: optimizerConstraints
              }}
              optimizerResult={optimizerResult}
              onRunOptimization={setOptimizerConstraints}
              onApplyRecommendation={handleApplyRecommendedCounters}
            />
          )}

          {currentSection === 'scenarios' && (
            <ScenarioLab
              activeParams={params}
              onLoadToWorkspace={(sc) => {
                setCurrentScenarioName(sc.name);
                setSelectedPresetId('custom');
                setParams({
                  lambda_rate: sc.lambda_rate,
                  mu_rate: sc.mu_rate,
                  c_servers: sc.c_servers
                });
                setCurrentSection('overview');
              }}
            />
          )}

          {currentSection === 'math' && <MathExplorer params={params} metrics={metrics} />}

          {currentSection === 'reports' && (
            <Reports
              scenarioTitle={currentScenarioName}
              params={params}
              metrics={metrics}
              optimizerResult={optimizerResult}
              optimizerConstraints={optimizerConstraints}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
