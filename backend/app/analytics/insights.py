from typing import List
from ..models.schemas import QueueMetrics, QueueParameters
from ..queueing.mmc import compute_mmc_metrics

def generate_system_insights(metrics: QueueMetrics) -> List[str]:
    insights: List[str] = []
    
    if not metrics.is_stable:
        deficit = metrics.deficit_rate
        insights.append(
            f"CRITICAL OVERLOAD: System is unstable (traffic intensity ρ = {metrics.traffic_intensity:.2f} ≥ 1.0). "
            f"Arrival demand ({metrics.lambda_rate:.1f} customers/hr) exceeds aggregate capacity ({metrics.total_capacity:.1f} customers/hr), "
            f"expanding the queue at +{deficit:.1f} customers/hr."
        )
        insights.append(
            f"IMMEDIATE ACTION: Open at least {metrics.min_servers_needed - metrics.c_servers} additional counter(s) "
            f"(total {metrics.min_servers_needed}) to satisfy ρ < 1 and restore steady-state equilibrium."
        )
        return insights

    rho_pct = metrics.traffic_intensity_percent
    wq_min = metrics.wq_minutes if metrics.wq_minutes is not None else 0.0

    # Sensitivity: evaluate adding 1 counter
    params_plus_one = QueueParameters(
        lambda_rate=metrics.lambda_rate,
        mu_rate=metrics.mu_rate,
        c_servers=metrics.c_servers + 1
    )
    m_plus = compute_mmc_metrics(params_plus_one)

    if rho_pct >= 85.0:
        insights.append(
            f"HIGH CONGESTION SENSITIVITY: Utilization is {rho_pct:.1f}%. Above 85%, Erlang C waiting times escalate sharply under minor arrival bursts."
        )
        if m_plus.is_stable and m_plus.wq_minutes is not None:
            delta_min = wq_min - m_plus.wq_minutes
            insights.append(
                f"CAPACITY LEVERAGE: Adding 1 counter ({metrics.c_servers} → {metrics.c_servers + 1}) "
                f"reduces expected waiting time by {delta_min:.2f} min ({wq_min:.2f}m → {m_plus.wq_minutes:.2f}m) "
                f"and lowers utilization to {m_plus.traffic_intensity_percent:.1f}%."
            )
    elif rho_pct >= 70.0:
        insights.append(
            f"BALANCED OPERATION: Utilization sits at {rho_pct:.1f}%, balancing staff productivity with a predictable mean wait of {wq_min:.2f} minutes."
        )
        if m_plus.is_stable and m_plus.wq_minutes is not None:
            insights.append(
                f"PEAK HEADROOM: Activating 1 reserve counter would lower expected wait to {m_plus.wq_minutes:.2f} minutes during surge periods."
            )
    else:
        insights.append(
            f"COMFORTABLE HEADROOM: Utilization is {rho_pct:.1f}% with low expected queue delay ({wq_min:.2f} minutes) and ample idle reserve."
        )
        if metrics.c_servers > 1:
            params_minus_one = QueueParameters(
                lambda_rate=metrics.lambda_rate,
                mu_rate=metrics.mu_rate,
                c_servers=metrics.c_servers - 1
            )
            m_minus = compute_mmc_metrics(params_minus_one)
            if m_minus.is_stable:
                insights.append(
                    f"STAFFING CONSOLIDATION OPTION: Running {metrics.c_servers - 1} instead of {metrics.c_servers} counters "
                    f"keeps the system stable at {m_minus.traffic_intensity_percent:.1f}% utilization with an expected wait of {m_minus.wq_minutes:.2f} minutes."
                )

    # Little's Law verification insight
    insights.append(
        f"LITTLE'S LAW CHECK: Lq = λ · Wq ({metrics.lq:.2f} = {metrics.lambda_rate:.1f} × {metrics.wq_hours:.4f} hrs). "
        f"Total system occupancy averages {metrics.l:.2f} customers across {metrics.c_servers} channels."
    )

    return insights
