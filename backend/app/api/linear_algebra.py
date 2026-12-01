from fastapi import APIRouter, HTTPException
from ..models.schemas import (
    LinearAlgebraAllocationRequest,
    LinearAlgebraAllocationResponse
)
from ..linear_algebra.allocation import solve_linear_resource_allocation

router = APIRouter(prefix="/linear-algebra", tags=["Linear Algebra Explorer"])

@router.post("/solve", response_model=LinearAlgebraAllocationResponse)
def solve_allocation(req: LinearAlgebraAllocationRequest):
    if not req.capacity_matrix or not req.demand_vector:
        raise HTTPException(status_code=400, detail="Capacity matrix and demand vector are required.")
    
    m = len(req.demand_vector)
    if len(req.capacity_matrix) != m:
        raise HTTPException(status_code=400, detail=f"Matrix rows ({len(req.capacity_matrix)}) must match demand vector length ({m}).")

    return solve_linear_resource_allocation(req)

@router.get("/sample-problem", response_model=LinearAlgebraAllocationRequest)
def get_sample_problem():
    return LinearAlgebraAllocationRequest(
        department_names=["General Triage", "Complex Consultations", "Express Document Pickups"],
        counter_type_names=["Standard Officer", "Senior Specialist", "Automated Kiosk"],
        capacity_matrix=[
            [8.0, 5.0, 15.0],   # General Triage rates
            [2.0, 7.0, 0.0],    # Complex Consultation rates
            [12.0, 10.0, 25.0]  # Express Pickup rates
        ],
        demand_vector=[45.0, 18.0, 60.0],
        cost_per_counter_vector=[30.0, 60.0, 15.0],
        max_counters_per_type=[10, 8, 12]
    )
