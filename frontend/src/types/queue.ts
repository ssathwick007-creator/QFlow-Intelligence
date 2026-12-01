export interface QueueParameters {
  lambda_rate: number;
  mu_rate: number;
  c_servers: number;
}

export interface MathStep {
  name: string;
  symbol: string;
  formula_latex: string;
  substitution_latex: string;
  result_formatted: string;
  explanation: string;
}

export type QueueStatus = 'STABLE' | 'HIGH_LOAD' | 'CRITICAL_CONGESTION' | 'UNSTABLE';

export interface QueueMetrics {
  lambda_rate: number;
  mu_rate: number;
  c_servers: number;
  offered_load: number;
  total_capacity: number;
  traffic_intensity: number;
  traffic_intensity_percent: number;
  is_stable: boolean;
  status: QueueStatus;
  p0: number | null;
  erlang_c: number | null;
  lq: number | null;
  l: number | null;
  wq_hours: number | null;
  wq_minutes: number | null;
  w_hours: number | null;
  w_minutes: number | null;
  throughput: number;
  min_servers_needed: number;
  deficit_rate: number;
  stability_message: string;
  math_steps: MathStep[];
}

export interface SimulationConfig {
  lambda_rate: number;
  mu_rate: number;
  c_servers: number;
  duration_minutes: number;
  seed?: number;
  poisson_arrivals: boolean;
  exponential_service: boolean;
}

export interface CustomerEvent {
  customer_id: number;
  arrival_time: number;
  service_start_time: number;
  service_completion_time: number;
  waiting_time: number;
  service_duration: number;
  total_system_time: number;
  assigned_counter: number;
}

export interface CounterStat {
  counter_id: number;
  is_active: boolean;
  customers_served: number;
  total_busy_time: number;
  utilization_percent: number;
  idle_time: number;
}

export interface SimulationTimeSeriesPoint {
  timestamp_minute: number;
  queue_length: number;
  active_in_service: number;
  total_in_system: number;
  cumulative_arrivals: number;
  cumulative_departures: number;
  instantaneous_waiting_time: number;
}

export interface SimulationResult {
  config: SimulationConfig;
  total_customers_arrived: number;
  total_customers_served: number;
  customers_still_waiting: number;
  customers_in_service: number;
  simulated_avg_waiting_time_minutes: number;
  simulated_avg_service_time_minutes: number;
  simulated_avg_system_time_minutes: number;
  simulated_avg_queue_length: number;
  simulated_avg_system_customers: number;
  simulated_overall_utilization_percent: number;
  theoretical_metrics?: QueueMetrics;
  counter_stats: CounterStat[];
  time_series: SimulationTimeSeriesPoint[];
  recent_events: CustomerEvent[];
}

export interface OptimizerConstraints {
  target_max_wait_time_minutes: number;
  max_acceptable_utilization_percent: number;
  min_servers: number;
  max_servers: number;
  cost_per_counter_hour: number;
  cost_per_customer_wait_hour: number;
  mode: 'MIN_RESOURCE' | 'BALANCED_EFFICIENCY';
}

export interface OptimizerInput {
  lambda_rate: number;
  mu_rate: number;
  current_counters: number;
  constraints: OptimizerConstraints;
}

export interface ServerEvaluationRow {
  servers: number;
  is_stable: boolean;
  utilization_percent: number;
  wq_minutes: number | null;
  lq: number | null;
  cost_servers_per_hour: number;
  cost_waiting_per_hour: number | null;
  total_cost_per_hour: number | null;
  satisfies_wait_target: boolean;
  satisfies_utilization_target: boolean;
  is_feasible: boolean;
}

export interface OptimizerResult {
  lambda_rate: number;
  mu_rate: number;
  current_counters: number;
  recommended_counters: number;
  current_metrics: QueueMetrics;
  recommended_metrics: QueueMetrics;
  evaluations: ServerEvaluationRow[];
  waiting_time_reduction_percent: number;
  queue_length_reduction_percent: number;
  utilization_change_percent: number;
  recommendation_summary: string;
  explanation_narrative: string;
  is_recommendation_feasible: boolean;
}

export interface ScenarioConfig {
  id: string;
  name: string;
  description: string;
  lambda_rate: number;
  mu_rate: number;
  c_servers: number;
  cost_per_counter: number;
}

export interface ScenarioComparisonRequest {
  scenarios: ScenarioConfig[];
}

export interface ScenarioComparisonItem {
  scenario: ScenarioConfig;
  metrics: QueueMetrics;
  hourly_operating_cost: number;
  relative_performance_score: number;
}

export interface ScenarioComparisonResponse {
  results: ScenarioComparisonItem[];
  best_wait_time_scenario_id: string;
  best_utilization_scenario_id: string;
  best_cost_scenario_id: string;
  insights: string[];
}

export interface LinearAlgebraAllocationRequest {
  department_names: string[];
  counter_type_names: string[];
  capacity_matrix: number[][];
  demand_vector: number[];
  cost_per_counter_vector: number[];
  max_counters_per_type?: number[];
}

export interface LinearAlgebraAllocationResponse {
  allocation_vector: number[];
  provided_capacity_vector: number[];
  demand_vector: number[];
  slack_vector: number[];
  is_all_demand_satisfied: boolean;
  total_cost: number;
  matrix_rank: number;
  matrix_shape: number[];
  condition_number: number | null;
  mathematical_derivation: string;
}

export interface AuditReportData {
  report_id: string;
  timestamp: string;
  scenario_title: string;
  parameters: QueueParameters;
  metrics: QueueMetrics;
  optimizer_result?: OptimizerResult;
  executive_summary: string;
  operational_risks: string[];
  action_items: string[];
}
