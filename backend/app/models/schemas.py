from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class QueueParameters(BaseModel):
    lambda_rate: float = Field(..., gt=0, description="Customer arrival rate per hour (lambda)")
    mu_rate: float = Field(..., gt=0, description="Service rate per counter per hour (mu)")
    c_servers: int = Field(..., ge=1, description="Number of parallel active counters (c)")

class MathStep(BaseModel):
    name: str
    symbol: str
    formula_latex: str
    substitution_latex: str
    result_formatted: str
    explanation: str

class QueueMetrics(BaseModel):
    lambda_rate: float
    mu_rate: float
    c_servers: int
    offered_load: float
    total_capacity: float
    traffic_intensity: float
    traffic_intensity_percent: float
    is_stable: bool
    status: str  # "STABLE", "HIGH_LOAD", "CRITICAL_CONGESTION", "UNSTABLE"
    p0: Optional[float] = None
    erlang_c: Optional[float] = None
    lq: Optional[float] = None
    l: Optional[float] = None
    wq_hours: Optional[float] = None
    wq_minutes: Optional[float] = None
    w_hours: Optional[float] = None
    w_minutes: Optional[float] = None
    throughput: float
    min_servers_needed: int
    deficit_rate: float = 0.0
    stability_message: str
    math_steps: List[MathStep] = []

class SimulationConfig(BaseModel):
    lambda_rate: float = Field(..., gt=0)
    mu_rate: float = Field(..., gt=0)
    c_servers: int = Field(..., ge=1, le=50)
    duration_minutes: float = Field(default=60.0, gt=0, le=480.0)
    seed: Optional[int] = Field(default=42)
    poisson_arrivals: bool = True
    exponential_service: bool = True

class CustomerEvent(BaseModel):
    customer_id: int
    arrival_time: float
    service_start_time: float
    service_completion_time: float
    waiting_time: float
    service_duration: float
    total_system_time: float
    assigned_counter: int

class CounterStat(BaseModel):
    counter_id: int
    is_active: bool
    customers_served: int
    total_busy_time: float
    utilization_percent: float
    idle_time: float

class SimulationTimeSeriesPoint(BaseModel):
    timestamp_minute: float
    queue_length: int
    active_in_service: int
    total_in_system: int
    cumulative_arrivals: int
    cumulative_departures: int
    instantaneous_waiting_time: float

class SimulationResult(BaseModel):
    config: SimulationConfig
    total_customers_arrived: int
    total_customers_served: int
    customers_still_waiting: int
    customers_in_service: int
    simulated_avg_waiting_time_minutes: float
    simulated_avg_service_time_minutes: float
    simulated_avg_system_time_minutes: float
    simulated_avg_queue_length: float
    simulated_avg_system_customers: float
    simulated_overall_utilization_percent: float
    theoretical_metrics: Optional[QueueMetrics] = None
    counter_stats: List[CounterStat]
    time_series: List[SimulationTimeSeriesPoint]
    recent_events: List[CustomerEvent]

class OptimizerConstraints(BaseModel):
    target_max_wait_time_minutes: float = Field(default=5.0, gt=0)
    max_acceptable_utilization_percent: float = Field(default=85.0, gt=0, le=100.0)
    min_servers: int = Field(default=1, ge=1)
    max_servers: int = Field(default=20, ge=1)
    cost_per_counter_hour: float = Field(default=25.0, ge=0)
    cost_per_customer_wait_hour: float = Field(default=40.0, ge=0)
    mode: str = Field(default="MIN_RESOURCE", description="'MIN_RESOURCE' or 'BALANCED_EFFICIENCY'")

class OptimizerInput(BaseModel):
    lambda_rate: float = Field(..., gt=0)
    mu_rate: float = Field(..., gt=0)
    current_counters: int = Field(..., ge=1)
    constraints: OptimizerConstraints

class ServerEvaluationRow(BaseModel):
    servers: int
    is_stable: bool
    utilization_percent: float
    wq_minutes: Optional[float] = None
    lq: Optional[float] = None
    cost_servers_per_hour: float
    cost_waiting_per_hour: Optional[float] = None
    total_cost_per_hour: Optional[float] = None
    satisfies_wait_target: bool
    satisfies_utilization_target: bool
    is_feasible: bool

class OptimizerResult(BaseModel):
    lambda_rate: float
    mu_rate: float
    current_counters: int
    recommended_counters: int
    current_metrics: QueueMetrics
    recommended_metrics: QueueMetrics
    evaluations: List[ServerEvaluationRow]
    waiting_time_reduction_percent: float
    queue_length_reduction_percent: float
    utilization_change_percent: float
    recommendation_summary: str
    explanation_narrative: str
    is_recommendation_feasible: bool

class ScenarioConfig(BaseModel):
    id: str
    name: str
    description: str
    lambda_rate: float
    mu_rate: float
    c_servers: int
    cost_per_counter: float = 25.0

class ScenarioComparisonRequest(BaseModel):
    scenarios: List[ScenarioConfig]

class ScenarioComparisonItem(BaseModel):
    scenario: ScenarioConfig
    metrics: QueueMetrics
    hourly_operating_cost: float
    relative_performance_score: float

class ScenarioComparisonResponse(BaseModel):
    results: List[ScenarioComparisonItem]
    best_wait_time_scenario_id: str
    best_utilization_scenario_id: str
    best_cost_scenario_id: str
    insights: List[str]

class LinearAlgebraAllocationRequest(BaseModel):
    # A x >= d
    # A is m x n capacity matrix (rows: customer demand types, cols: counter types)
    department_names: List[str]
    counter_type_names: List[str]
    capacity_matrix: List[List[float]] # A[i][j]: service rate of counter j for dept i
    demand_vector: List[float]         # d[i]: arrival rate for dept i
    cost_per_counter_vector: List[float] # c[j]: cost per counter type
    max_counters_per_type: Optional[List[int]] = None

class LinearAlgebraAllocationResponse(BaseModel):
    allocation_vector: List[int]        # x[j]
    provided_capacity_vector: List[float] # A x
    demand_vector: List[float]
    slack_vector: List[float]           # A x - d
    is_all_demand_satisfied: bool
    total_cost: float
    matrix_rank: int
    matrix_shape: List[int]
    condition_number: Optional[float] = None
    mathematical_derivation: str

class AuditReportData(BaseModel):
    report_id: str
    timestamp: str
    scenario_title: str
    parameters: QueueParameters
    metrics: QueueMetrics
    optimizer_result: Optional[OptimizerResult] = None
    executive_summary: str
    operational_risks: List[str]
    action_items: List[str]
