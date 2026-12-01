import math
from typing import List, Dict, Any
from ..models.schemas import (
    OptimizerInput,
    OptimizerResult,
    ServerEvaluationRow,
    QueueParameters,
    QueueMetrics
)
from ..queueing.mmc import compute_mmc_metrics

def run_resource_optimizer(opt_input: OptimizerInput) -> OptimizerResult:
    lam = float(opt_input.lambda_rate)
    mu = float(opt_input.mu_rate)
    curr_c = int(opt_input.current_counters)
    constraints = opt_input.constraints

    target_wq_min = float(constraints.target_max_wait_time_minutes)
    max_util_pct = float(constraints.max_acceptable_utilization_percent)
    min_c = max(1, constraints.min_servers)
    max_c = max(min_c, min(50, constraints.max_servers))
    cost_server = float(constraints.cost_per_counter_hour)
    cost_wait = float(constraints.cost_per_customer_wait_hour)
    mode = constraints.mode.upper()

    evaluations: List[ServerEvaluationRow] = []
    
    # We evaluate all c from min_c to max_c
    best_c: int = curr_c
    best_score = float('inf')
    found_feasible = False

    min_stable_c = math.floor(lam / mu) + 1

    for c in range(min_c, max_c + 1):
        params = QueueParameters(lambda_rate=lam, mu_rate=mu, c_servers=c)
        m = compute_mmc_metrics(params)

        server_cost = c * cost_server

        if not m.is_stable:
            evaluations.append(ServerEvaluationRow(
                servers=c,
                is_stable=False,
                utilization_percent=round(m.traffic_intensity_percent, 1),
                wq_minutes=None,
                lq=None,
                cost_servers_per_hour=round(server_cost, 2),
                cost_waiting_per_hour=None,
                total_cost_per_hour=None,
                satisfies_wait_target=False,
                satisfies_utilization_target=False,
                is_feasible=False
            ))
            continue

        wq_min = m.wq_minutes
        util_pct = m.traffic_intensity_percent
        lq = m.lq

        # Waiting cost per hour = lambda * Wq (in hours) * cost_wait = Lq * cost_wait
        waiting_cost = (m.wq_hours if m.wq_hours else 0.0) * lam * cost_wait
        total_cost = server_cost + waiting_cost

        sat_wait = (wq_min <= target_wq_min) if wq_min is not None else False
        sat_util = (util_pct <= max_util_pct)
        is_feas = sat_wait and sat_util

        evaluations.append(ServerEvaluationRow(
            servers=c,
            is_stable=True,
            utilization_percent=round(util_pct, 1),
            wq_minutes=round(wq_min, 2) if wq_min is not None else None,
            lq=round(lq, 2) if lq is not None else None,
            cost_servers_per_hour=round(server_cost, 2),
            cost_waiting_per_hour=round(waiting_cost, 2),
            total_cost_per_hour=round(total_cost, 2),
            satisfies_wait_target=sat_wait,
            satisfies_utilization_target=sat_util,
            is_feasible=is_feas
        ))

        if mode == "MIN_RESOURCE":
            # Mode A: Smallest c that satisfies feasibility (or stability + wait target)
            if is_feas and not found_feasible:
                best_c = c
                found_feasible = True
        elif mode == "BALANCED_EFFICIENCY":
            # Mode B: Minimum total cost function
            if total_cost < best_score:
                best_score = total_cost
                best_c = c
                found_feasible = is_feas

    # Fallback if no configuration satisfied strict constraints or no stable configuration existed in [min_c, max_c]
    if mode == "MIN_RESOURCE" and not found_feasible:
        # Pick the stable server count that gets closest to target wait time
        stable_rows = [r for r in evaluations if r.is_stable and r.wq_minutes is not None]
        if stable_rows:
            best_c = min(stable_rows, key=lambda r: r.wq_minutes).servers
        else:
            best_c = max(max_c, min_stable_c)
    elif mode == "BALANCED_EFFICIENCY" and best_score == float('inf'):
        # Never recommend an unstable configuration
        best_c = max(max_c, min_stable_c)

    # Current metrics vs Recommended metrics
    current_metrics = compute_mmc_metrics(QueueParameters(lambda_rate=lam, mu_rate=mu, c_servers=curr_c))
    recommended_metrics = compute_mmc_metrics(QueueParameters(lambda_rate=lam, mu_rate=mu, c_servers=best_c))

    # Delta reductions
    if current_metrics.is_stable and current_metrics.wq_minutes and current_metrics.wq_minutes > 0:
        rec_wq = recommended_metrics.wq_minutes if recommended_metrics.wq_minutes else 0.0
        wait_reduction_pct = max(0.0, ((current_metrics.wq_minutes - rec_wq) / current_metrics.wq_minutes) * 100.0)
    elif not current_metrics.is_stable and recommended_metrics.is_stable:
        wait_reduction_pct = 100.0
    else:
        wait_reduction_pct = 0.0

    if current_metrics.is_stable and current_metrics.lq and current_metrics.lq > 0:
        rec_lq = recommended_metrics.lq if recommended_metrics.lq else 0.0
        queue_reduction_pct = max(0.0, ((current_metrics.lq - rec_lq) / current_metrics.lq) * 100.0)
    elif not current_metrics.is_stable and recommended_metrics.is_stable:
        queue_reduction_pct = 100.0
    else:
        queue_reduction_pct = 0.0

    util_delta = recommended_metrics.traffic_intensity_percent - current_metrics.traffic_intensity_percent

    # Generate recommendation summary
    if best_c > curr_c:
        summary = f"Add {best_c - curr_c} counter{'s' if best_c - curr_c > 1 else ''} (increase from {curr_c} to {best_c}) to satisfy SLA target."
    elif best_c < curr_c:
        summary = f"Consolidate {curr_c - best_c} counter{'s' if curr_c - best_c > 1 else ''} (reduce from {curr_c} to {best_c}) to optimize resource cost without violating SLA."
    else:
        summary = f"Maintain {curr_c} counters. Current allocation is already optimal for current demand and constraints."

    # Detailed explanation
    narrative = (
        f"With an arrival demand of {lam:.1f} customers/hour and individual service capacity of {mu:.1f} customers/hour per counter, "
        f"operating with {curr_c} counter{'s' if curr_c > 1 else ''} yields a utilization of {current_metrics.traffic_intensity_percent:.1f}%. "
    )
    if not current_metrics.is_stable:
        narrative += (
            f"Crucially, the current allocation is UNSTABLE because aggregate service capacity ({curr_c * mu:.1f}/hr) "
            f"is below arrival demand ({lam:.1f}/hr). The optimizer recommends {best_c} counters, restoring stability "
            f"and bringing average waiting time down to {recommended_metrics.wq_minutes:.2f} minutes."
        )
    else:
        narrative += (
            f"By operating {best_c} counters under the {mode.replace('_', ' ').title()} strategy, expected waiting time in queue "
            f"becomes {recommended_metrics.wq_minutes:.2f} minutes (target: {target_wq_min:.1f} mins) with an average queue length of "
            f"{recommended_metrics.lq:.2f} customers."
        )

    return OptimizerResult(
        lambda_rate=lam,
        mu_rate=mu,
        current_counters=curr_c,
        recommended_counters=best_c,
        current_metrics=current_metrics,
        recommended_metrics=recommended_metrics,
        evaluations=evaluations,
        waiting_time_reduction_percent=round(wait_reduction_pct, 1),
        queue_length_reduction_percent=round(queue_reduction_pct, 1),
        utilization_change_percent=round(util_delta, 1),
        recommendation_summary=summary,
        explanation_narrative=narrative,
        is_recommendation_feasible=any(r.is_feasible and r.servers == best_c for r in evaluations)
    )
