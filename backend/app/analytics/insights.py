from typing import List
from ..models.schemas import QueueMetrics, QueueParameters
from ..queueing.mmc import compute_mmc_metrics

def generate_system_insights(metrics: QueueMetrics) -> List[str]:
    insights: List[str] = []
    
    if not metrics.is_stable:
        deficit = metrics.deficit_rate
        insights.append(
            f"CRITICAL WARNING: The current system is mathematically unstable (traffic intensity rho = {metrics.traffic_intensity:.2f} >= 1.0). "
            f"Demand of {metrics.lambda_rate:.1f} customers/hr exceeds total capacity of {metrics.total_capacity:.1f} customers/hr. "
            f"The queue is accumulating at a deficit of +{deficit:.1f} customers/hr."
        )
        insights.append(
            f"IMMEDIATE ACTION: Deploy at least {metrics.min_servers_needed - metrics.c_servers} additional counter(s) "
            f"(total {metrics.min_servers_needed}) to satisfy the minimal stability condition."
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
            f"HIGH SENSITIVITY ZONE: Current counter utilization is {rho_pct:.1f}%. In queueing theory, "
            f"as utilization exceeds 85%, wait times increase exponentially with small variations in arrival rate."
        )
        if m_plus.is_stable and m_plus.wq_minutes is not None:
            delta_min = wq_min - m_plus.wq_minutes
            insights.append(
                f"RESOURCE LEVERAGE: Opening 1 additional counter (from {metrics.c_servers} to {metrics.c_servers + 1}) "
                f"will slash average waiting time by {delta_min:.2f} minutes (from {wq_min:.2f}m to {m_plus.wq_minutes:.2f}m), "
                f"reducing utilization to {m_plus.traffic_intensity_percent:.1f}%."
            )
    elif rho_pct >= 70.0:
        insights.append(
            f"BALANCED OPERATION: The system is operating at healthy utilization ({rho_pct:.1f}%). "
            f"Counters are productive while maintaining a predictable queue delay of {wq_min:.2f} minutes."
        )
        if m_plus.is_stable and m_plus.wq_minutes is not None:
            insights.append(
                f"CAPACITY HEADROOM: Adding 1 counter would lower waiting time to {m_plus.wq_minutes:.2f} mins, "
                f"providing a buffer against sudden peak arrival bursts."
            )
    else:
        insights.append(
            f"UNDER-UTILIZATION / EXCESS CAPACITY: Current counter utilization is only {rho_pct:.1f}%. "
            f"Waiting time is negligible ({wq_min:.2f} minutes), but resource idle time is high."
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
                    f"COST CONSOLIDATION OPPORTUNITY: Consolidating 1 counter (operating {metrics.c_servers - 1} instead of {metrics.c_servers}) "
                    f"keeps the system stable at {m_minus.traffic_intensity_percent:.1f}% utilization, saving operational costs while maintaining waiting time at {m_minus.wq_minutes:.2f} minutes."
                )

    # Little's Law verification insight
    insights.append(
        f"LITTLE'S LAW VERIFICATION: L_q = lambda * W_q ({metrics.lq:.2f} = {metrics.lambda_rate:.1f} * {metrics.wq_hours:.4f} hrs). "
        f"Total customers in facility averages {metrics.l:.2f} across all {metrics.c_servers} service channels."
    )

    return insights
