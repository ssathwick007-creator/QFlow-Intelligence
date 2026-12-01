from fastapi import APIRouter, Response
from typing import Optional
from ..models.schemas import QueueParameters, OptimizerInput, AuditReportData
from ..queueing.mmc import compute_mmc_metrics
from ..optimization.optimizer import run_resource_optimizer
from ..reports.generator import generate_audit_report, generate_csv_export

router = APIRouter(prefix="/reports", tags=["Operational Reports"])

@router.post("/generate", response_model=AuditReportData)
def create_report(
    scenario_title: str,
    params: QueueParameters,
    run_opt: bool = True,
    target_max_wait: float = 5.0,
    max_util: float = 85.0,
    min_servers: int = 1,
    max_servers: int = 12,
    cost_per_counter: float = 30.0,
    cost_per_wait: float = 40.0,
    opt_mode: str = "MIN_RESOURCE"
):
    metrics = compute_mmc_metrics(params)
    opt_result = None
    if run_opt:
        opt_input = OptimizerInput(
            lambda_rate=params.lambda_rate,
            mu_rate=params.mu_rate,
            current_counters=params.c_servers,
            constraints={
                "target_max_wait_time_minutes": max(0.1, target_max_wait),
                "max_acceptable_utilization_percent": min(99.9, max(1.0, max_util)),
                "min_servers": max(1, min_servers),
                "max_servers": max(max_servers, params.c_servers + 5),
                "cost_per_counter_hour": max(0.0, cost_per_counter),
                "cost_per_customer_wait_hour": max(0.0, cost_per_wait),
                "mode": opt_mode
            }
        )
        opt_result = run_resource_optimizer(opt_input)

    return generate_audit_report(scenario_title, params, metrics, opt_result)

@router.post("/export-csv")
def export_csv(
    params: QueueParameters,
    target_max_wait: float = 5.0,
    max_util: float = 85.0,
    min_servers: int = 1,
    max_servers: int = 12,
    cost_per_counter: float = 30.0,
    cost_per_wait: float = 40.0,
    opt_mode: str = "MIN_RESOURCE"
):
    metrics = compute_mmc_metrics(params)
    opt_input = OptimizerInput(
        lambda_rate=params.lambda_rate,
        mu_rate=params.mu_rate,
        current_counters=params.c_servers,
        constraints={
            "target_max_wait_time_minutes": max(0.1, target_max_wait),
            "max_acceptable_utilization_percent": min(99.9, max(1.0, max_util)),
            "min_servers": max(1, min_servers),
            "max_servers": max(max_servers, params.c_servers + 5),
            "cost_per_counter_hour": max(0.0, cost_per_counter),
            "cost_per_customer_wait_hour": max(0.0, cost_per_wait),
            "mode": opt_mode
        }
    )
    opt_result = run_resource_optimizer(opt_input)
    csv_content = generate_csv_export(metrics, opt_result)
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=qflow_audit_{int(params.lambda_rate)}_{params.c_servers}c.csv"}
    )
