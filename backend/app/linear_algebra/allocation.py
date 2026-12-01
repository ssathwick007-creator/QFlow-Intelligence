import numpy as np
from typing import List, Dict, Any, Optional
from scipy.optimize import milp, LinearConstraint, Bounds
from ..models.schemas import (
    LinearAlgebraAllocationRequest,
    LinearAlgebraAllocationResponse
)

def solve_linear_resource_allocation(req: LinearAlgebraAllocationRequest) -> LinearAlgebraAllocationResponse:
    A = np.array(req.capacity_matrix, dtype=float)
    d = np.array(req.demand_vector, dtype=float)
    c = np.array(req.cost_per_counter_vector, dtype=float)

    m, n = A.shape
    
    # Upper bounds on counters
    if req.max_counters_per_type and len(req.max_counters_per_type) == n:
        ub = np.array(req.max_counters_per_type, dtype=float)
    else:
        ub = np.full(n, 30.0)

    # Solve Mixed Integer Linear Program (MILP):
    # min c^T x
    # s.t. A x >= d
    #      0 <= x <= ub, x in Z^n
    constraints = LinearConstraint(A, lb=d, ub=np.inf)
    integrality = np.ones(n) # All variables are integers
    bounds = Bounds(lb=np.zeros(n), ub=ub)

    res = milp(c=c, integrality=integrality, constraints=constraints, bounds=bounds)

    if res.success:
        x_sol = np.round(res.x).astype(int).tolist()
        provided_capacity = (A @ np.array(x_sol)).tolist()
        slack = (np.array(provided_capacity) - d).tolist()
        total_cost = float(np.dot(c, x_sol))
        is_satisfied = all(s >= -1e-5 for s in slack)
    else:
        # Heuristic fallback: allocate ceiling of demand divided by diagonal or max service rate
        x_fallback = []
        for j in range(n):
            rates = A[:, j]
            max_rate = np.max(rates) if np.max(rates) > 0 else 1.0
            x_fallback.append(int(np.ceil(np.mean(d) / max_rate)))
        x_sol = x_fallback
        provided_capacity = (A @ np.array(x_sol)).tolist()
        slack = (np.array(provided_capacity) - d).tolist()
        total_cost = float(np.dot(c, x_sol))
        is_satisfied = all(s >= -1e-5 for s in slack)

    # Matrix analysis
    rank = int(np.linalg.matrix_rank(A))
    cond_num = None
    try:
        if m > 1 and n > 1:
            cond_num = float(np.linalg.cond(A))
    except Exception:
        cond_num = None

    derivation = (
        f"1. Linear System Formulation: Let x in Z_+^{n} represent the number of active counters for each counter class.\n"
        f"2. Capacity Matrix A in R_+^{{{m}x{n}}} defines the service capability: A_ij = hourly service rate of counter type j for demand class i.\n"
        f"3. Demand Vector d in R_+^{m} specifies customer arrival rates across departments.\n"
        f"4. Feasibility Criterion: Aggregate capacity must satisfy A x >= d for all departments.\n"
        f"5. Cost Minimization Objective: min c^T x subject to A x >= d and 0 <= x_j <= {int(ub[0])}.\n"
        f"6. Distinction from Queueing Theory: While A x >= d establishes linear boundary stability (rho_i < 1),\n"
        f"   actual queue delays W_q are highly non-linear functions governed by Erlang C formulas and Markov chain birth-death rates."
    )

    return LinearAlgebraAllocationResponse(
        allocation_vector=x_sol,
        provided_capacity_vector=[round(p, 2) for p in provided_capacity],
        demand_vector=[round(float(v), 2) for v in d],
        slack_vector=[round(s, 2) for s in slack],
        is_all_demand_satisfied=is_satisfied,
        total_cost=round(total_cost, 2),
        matrix_rank=rank,
        matrix_shape=[m, n],
        condition_number=round(cond_num, 3) if cond_num is not None else None,
        mathematical_derivation=derivation
    )
