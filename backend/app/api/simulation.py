from fastapi import APIRouter, HTTPException
from ..models.schemas import SimulationConfig, SimulationResult
from ..simulation.des import run_discrete_event_simulation

router = APIRouter(prefix="/simulation", tags=["Discrete Event Simulation"])

@router.post("/run", response_model=SimulationResult)
def run_simulation(config: SimulationConfig):
    if config.lambda_rate <= 0 or config.mu_rate <= 0:
        raise HTTPException(status_code=400, detail="Arrival and service rates must be strictly positive.")
    if config.c_servers < 1 or config.c_servers > 50:
        raise HTTPException(status_code=400, detail="Counter count must be between 1 and 50.")
    if config.duration_minutes <= 0 or config.duration_minutes > 480:
        raise HTTPException(status_code=400, detail="Duration must be between 1 and 480 minutes.")
    
    return run_discrete_event_simulation(config)
