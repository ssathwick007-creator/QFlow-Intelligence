from fastapi import APIRouter, HTTPException
from ..models.schemas import QueueParameters, QueueMetrics
from ..queueing.mmc import compute_mmc_metrics
from ..analytics.insights import generate_system_insights

router = APIRouter(prefix="/queue", tags=["Queue Analytics"])

@router.post("/calculate", response_model=QueueMetrics)
def calculate_queue_metrics(params: QueueParameters):
    if params.lambda_rate <= 0:
        raise HTTPException(status_code=400, detail="Arrival rate (lambda) must be strictly positive.")
    if params.mu_rate <= 0:
        raise HTTPException(status_code=400, detail="Service rate (mu) must be strictly positive.")
    if params.c_servers < 1:
        raise HTTPException(status_code=400, detail="Active counters (c) must be at least 1.")
    return compute_mmc_metrics(params)

@router.post("/insights")
def get_insights(params: QueueParameters):
    metrics = compute_mmc_metrics(params)
    insights = generate_system_insights(metrics)
    return {"metrics": metrics, "insights": insights}
