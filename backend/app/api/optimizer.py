from fastapi import APIRouter, HTTPException
from ..models.schemas import OptimizerInput, OptimizerResult
from ..optimization.optimizer import run_resource_optimizer

router = APIRouter(prefix="/optimizer", tags=["Resource Optimizer"])

@router.post("/optimize", response_model=OptimizerResult)
def optimize_resources(opt_input: OptimizerInput):
    if opt_input.lambda_rate <= 0 or opt_input.mu_rate <= 0:
        raise HTTPException(status_code=400, detail="Arrival and service rates must be positive.")
    if opt_input.current_counters < 1:
        raise HTTPException(status_code=400, detail="Current counters must be at least 1.")
    return run_resource_optimizer(opt_input)
