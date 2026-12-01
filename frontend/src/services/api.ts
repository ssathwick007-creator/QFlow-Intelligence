import {
  QueueParameters,
  QueueMetrics,
  SimulationConfig,
  SimulationResult,
  OptimizerInput,
  OptimizerResult,
  OptimizerConstraints,
  ScenarioConfig,
  ScenarioComparisonRequest,
  ScenarioComparisonResponse,
  LinearAlgebraAllocationRequest,
  LinearAlgebraAllocationResponse,
  AuditReportData
} from '../types/queue';
import { calculateLocalMMC, solveLinearAllocationFallback } from '../utils/math';

const API_BASE = '/api';

class ApiValidationError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers
    }
  });
  if (!response.ok) {
    const errorText = await response.text();
    if (response.status >= 400 && response.status < 500) {
      throw new ApiValidationError(response.status, `Validation Error (${response.status}): ${errorText}`);
    }
    throw new Error(`API Error (${response.status}): ${errorText}`);
  }
  return response.json();
}

export const api = {
  async calculateQueue(params: QueueParameters, signal?: AbortSignal): Promise<QueueMetrics> {
    try {
      return await fetchJson<QueueMetrics>(`${API_BASE}/queue/calculate`, {
        method: 'POST',
        body: JSON.stringify(params),
        signal
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError' || err instanceof ApiValidationError) throw err;
      return calculateLocalMMC(params);
    }
  },

  async getInsights(
    params: QueueParameters,
    signal?: AbortSignal
  ): Promise<{ metrics: QueueMetrics; insights: string[] }> {
    try {
      return await fetchJson<{ metrics: QueueMetrics; insights: string[] }>(`${API_BASE}/queue/insights`, {
        method: 'POST',
        body: JSON.stringify(params),
        signal
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError' || err instanceof ApiValidationError) throw err;
      const metrics = calculateLocalMMC(params);
      const insights = [
        metrics.is_stable
          ? `System operating at ${metrics.traffic_intensity_percent.toFixed(1)}% utilization with average wait time of ${metrics.wq_minutes?.toFixed(2) ?? '0.00'} mins.`
          : `CRITICAL: Queue unstable. Capacity deficit of ${metrics.deficit_rate.toFixed(1)} customers/hr.`
      ];
      return { metrics, insights };
    }
  },

  async runSimulation(config: SimulationConfig, signal?: AbortSignal): Promise<SimulationResult> {
    return await fetchJson<SimulationResult>(`${API_BASE}/simulation/run`, {
      method: 'POST',
      body: JSON.stringify(config),
      signal
    });
  },

  async optimizeResources(input: OptimizerInput, signal?: AbortSignal): Promise<OptimizerResult> {
    try {
      return await fetchJson<OptimizerResult>(`${API_BASE}/optimizer/optimize`, {
        method: 'POST',
        body: JSON.stringify(input),
        signal
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError' || err instanceof ApiValidationError) throw err;
      const evaluations = [];
      const lam = input.lambda_rate;
      const mu = input.mu_rate;
      const minC = Math.max(1, input.constraints.min_servers);
      const maxC = Math.max(minC, Math.min(50, input.constraints.max_servers));
      const mode = input.constraints.mode;
      const minStableC = Math.floor(lam / mu) + 1;

      let bestC = input.current_counters;
      let bestScore = Infinity;
      let foundFeas = false;

      for (let c = minC; c <= maxC; c++) {
        const m = calculateLocalMMC({ lambda_rate: lam, mu_rate: mu, c_servers: c });
        const sc = c * input.constraints.cost_per_counter_hour;
        if (!m.is_stable || m.wq_minutes === null) {
          evaluations.push({
            servers: c,
            is_stable: false,
            utilization_percent: m.traffic_intensity_percent,
            wq_minutes: null,
            lq: null,
            cost_servers_per_hour: sc,
            cost_waiting_per_hour: null,
            total_cost_per_hour: null,
            satisfies_wait_target: false,
            satisfies_utilization_target: false,
            is_feasible: false
          });
          continue;
        }
        const wc = (m.wq_hours ?? 0) * lam * input.constraints.cost_per_customer_wait_hour;
        const tot = sc + wc;
        const satW = m.wq_minutes <= input.constraints.target_max_wait_time_minutes;
        const satU = m.traffic_intensity_percent <= input.constraints.max_acceptable_utilization_percent;
        const isF = satW && satU;

        evaluations.push({
          servers: c,
          is_stable: true,
          utilization_percent: Number(m.traffic_intensity_percent.toFixed(1)),
          wq_minutes: Number(m.wq_minutes.toFixed(2)),
          lq: m.lq !== null ? Number(m.lq.toFixed(2)) : null,
          cost_servers_per_hour: Number(sc.toFixed(2)),
          cost_waiting_per_hour: Number(wc.toFixed(2)),
          total_cost_per_hour: Number(tot.toFixed(2)),
          satisfies_wait_target: satW,
          satisfies_utilization_target: satU,
          is_feasible: isF
        });

        if (mode === 'MIN_RESOURCE') {
          if (isF && !foundFeas) {
            bestC = c;
            foundFeas = true;
          }
        } else if (tot < bestScore) {
          bestScore = tot;
          bestC = c;
          foundFeas = isF;
        }
      }

      if (mode === 'MIN_RESOURCE' && !foundFeas) {
        const stable = evaluations.filter((r) => r.is_stable && r.wq_minutes !== null);
        bestC = stable.length > 0 ? stable[stable.length - 1].servers : Math.max(maxC, minStableC);
      } else if (mode === 'BALANCED_EFFICIENCY' && bestScore === Infinity) {
        bestC = Math.max(maxC, minStableC);
      }

      const currM = calculateLocalMMC({ lambda_rate: lam, mu_rate: mu, c_servers: input.current_counters });
      const recM = calculateLocalMMC({ lambda_rate: lam, mu_rate: mu, c_servers: bestC });

      return {
        lambda_rate: lam,
        mu_rate: mu,
        current_counters: input.current_counters,
        recommended_counters: bestC,
        current_metrics: currM,
        recommended_metrics: recM,
        evaluations,
        waiting_time_reduction_percent:
          currM.is_stable && currM.wq_minutes && recM.wq_minutes !== null
            ? Math.max(0, ((currM.wq_minutes - recM.wq_minutes) / currM.wq_minutes) * 100)
            : !currM.is_stable && recM.is_stable
            ? 100
            : 0,
        queue_length_reduction_percent:
          currM.is_stable && currM.lq && recM.lq !== null
            ? Math.max(0, ((currM.lq - recM.lq) / currM.lq) * 100)
            : !currM.is_stable && recM.is_stable
            ? 100
            : 0,
        utilization_change_percent: Number((recM.traffic_intensity_percent - currM.traffic_intensity_percent).toFixed(1)),
        recommendation_summary:
          bestC > input.current_counters
            ? `Add ${bestC - input.current_counters} counter(s) (increase from ${input.current_counters} to ${bestC}).`
            : bestC < input.current_counters
            ? `Consolidate ${input.current_counters - bestC} counter(s) (reduce from ${input.current_counters} to ${bestC}).`
            : `Maintain ${input.current_counters} counters. Current allocation is optimal.`,
        explanation_narrative: `Evaluated ${mode === 'MIN_RESOURCE' ? 'minimum SLA-feasible' : 'total economic cost'} staffing across ${minC}–${maxC} counters.`,
        is_recommendation_feasible: evaluations.some((r) => r.is_feasible && r.servers === bestC)
      };
    }
  },

  async getPresetScenarios(): Promise<ScenarioConfig[]> {
    try {
      return await fetchJson<ScenarioConfig[]>(`${API_BASE}/scenarios/presets`);
    } catch {
      return [
        {
          id: 'scenario-baseline',
          name: 'Metropolitan Bank - Morning Peak',
          description: 'Peak arrival demand with 3 standard teller counters.',
          lambda_rate: 24.0,
          mu_rate: 10.0,
          c_servers: 3,
          cost_per_counter: 30.0
        },
        {
          id: 'scenario-optimized',
          name: 'Metropolitan Bank - Optimized Allocation',
          description: 'Same peak demand with 1 additional dynamic counter added.',
          lambda_rate: 24.0,
          mu_rate: 10.0,
          c_servers: 4,
          cost_per_counter: 30.0
        },
        {
          id: 'scenario-hospital',
          name: 'Hospital Emergency Triage',
          description: 'Emergency patient walk-in triage with 4 medical evaluation bays.',
          lambda_rate: 18.0,
          mu_rate: 6.0,
          c_servers: 4,
          cost_per_counter: 55.0
        },
        {
          id: 'scenario-dmv',
          name: 'Public Licensing Bureau',
          description: 'High volume citizen services during lunch rush.',
          lambda_rate: 45.0,
          mu_rate: 8.0,
          c_servers: 6,
          cost_per_counter: 25.0
        }
      ];
    }
  },

  async compareScenarios(request: ScenarioComparisonRequest): Promise<ScenarioComparisonResponse> {
    try {
      return await fetchJson<ScenarioComparisonResponse>(`${API_BASE}/scenarios/compare`, {
        method: 'POST',
        body: JSON.stringify(request)
      });
    } catch (err) {
      if (err instanceof ApiValidationError) throw err;
      const results = request.scenarios.map((sc: ScenarioConfig) => {
        const m = calculateLocalMMC({ lambda_rate: sc.lambda_rate, mu_rate: sc.mu_rate, c_servers: sc.c_servers });
        const cost = sc.c_servers * sc.cost_per_counter;
        return {
          scenario: sc,
          metrics: m,
          hourly_operating_cost: cost,
          relative_performance_score: m.is_stable ? Number(Math.max(0, 100 - (m.wq_minutes ?? 0) * 3 - cost * 0.1).toFixed(1)) : 0
        };
      });
      const stable = results.filter((r) => r.metrics.is_stable && r.metrics.wq_minutes !== null);
      const bestWait = stable.length > 0 ? stable.reduce((a, b) => ((a.metrics.wq_minutes ?? 999) <= (b.metrics.wq_minutes ?? 999) ? a : b)) : results[0];
      const bestUtil = stable.length > 0 ? stable.reduce((a, b) => (Math.abs(a.metrics.traffic_intensity_percent - 78) <= Math.abs(b.metrics.traffic_intensity_percent - 78) ? a : b)) : results[0];
      const bestCost = results.reduce((a, b) => (a.hourly_operating_cost <= b.hourly_operating_cost ? a : b));
      return {
        results,
        best_wait_time_scenario_id: bestWait.scenario.id,
        best_utilization_scenario_id: bestUtil.scenario.id,
        best_cost_scenario_id: bestCost.scenario.id,
        insights: ['Comparative evaluation computed using local steady-state M/M/c engine.']
      };
    }
  },

  async solveLinearAlgebra(req: LinearAlgebraAllocationRequest): Promise<LinearAlgebraAllocationResponse> {
    try {
      return await fetchJson<LinearAlgebraAllocationResponse>(`${API_BASE}/linear-algebra/solve`, {
        method: 'POST',
        body: JSON.stringify(req)
      });
    } catch (err) {
      if (err instanceof ApiValidationError) throw err;
      return solveLinearAllocationFallback(req);
    }
  },

  async getLinearAlgebraSample(): Promise<LinearAlgebraAllocationRequest> {
    try {
      return await fetchJson<LinearAlgebraAllocationRequest>(`${API_BASE}/linear-algebra/sample-problem`);
    } catch {
      return {
        department_names: ['General Triage', 'Complex Consultations', 'Express Document Pickups'],
        counter_type_names: ['Standard Officer', 'Senior Specialist', 'Automated Kiosk'],
        capacity_matrix: [
          [8.0, 5.0, 15.0],
          [2.0, 7.0, 0.0],
          [12.0, 10.0, 25.0]
        ],
        demand_vector: [45.0, 18.0, 60.0],
        cost_per_counter_vector: [30.0, 60.0, 15.0],
        max_counters_per_type: [10, 8, 12]
      };
    }
  },

  async generateReport(
    scenarioTitle: string,
    params: QueueParameters,
    constraints?: OptimizerConstraints
  ): Promise<AuditReportData> {
    const q = new URLSearchParams({
      scenario_title: scenarioTitle,
      run_opt: 'true',
      ...(constraints
        ? {
            target_max_wait: String(constraints.target_max_wait_time_minutes),
            max_util: String(constraints.max_acceptable_utilization_percent),
            min_servers: String(constraints.min_servers),
            max_servers: String(constraints.max_servers),
            cost_per_counter: String(constraints.cost_per_counter_hour),
            cost_per_wait: String(constraints.cost_per_customer_wait_hour),
            opt_mode: constraints.mode
          }
        : {})
    });
    try {
      return await fetchJson<AuditReportData>(`${API_BASE}/reports/generate?${q.toString()}`, {
        method: 'POST',
        body: JSON.stringify(params)
      });
    } catch (err) {
      if (err instanceof ApiValidationError) throw err;
      const m = calculateLocalMMC(params);
      return {
        report_id: `QFLOW-${Date.now()}`,
        timestamp: new Date().toISOString(),
        scenario_title: scenarioTitle,
        parameters: params,
        metrics: m,
        executive_summary: `Operational evaluation for ${scenarioTitle}. Utilization is ${m.traffic_intensity_percent.toFixed(1)}%.`,
        operational_risks: m.is_stable ? ['Monitor arrival surges above baseline forecast.'] : ['System unstable; arrival demand exceeds service capacity.'],
        action_items: m.is_stable ? ['Maintain current staff readiness.'] : [`Deploy ${m.min_servers_needed - m.c_servers} additional counters.`]
      };
    }
  },

  async downloadCsv(params: QueueParameters, constraints?: OptimizerConstraints): Promise<void> {
    const q = new URLSearchParams(
      constraints
        ? {
            target_max_wait: String(constraints.target_max_wait_time_minutes),
            max_util: String(constraints.max_acceptable_utilization_percent),
            min_servers: String(constraints.min_servers),
            max_servers: String(constraints.max_servers),
            cost_per_counter: String(constraints.cost_per_counter_hour),
            cost_per_wait: String(constraints.cost_per_customer_wait_hour),
            opt_mode: constraints.mode
          }
        : {}
    );
    const res = await fetch(`${API_BASE}/reports/export-csv?${q.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    if (!res.ok) {
      throw new Error(`CSV export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qflow_audit_${params.lambda_rate}arr_${params.c_servers}c.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }
};
