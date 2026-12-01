import math
from typing import Dict, Any, List
from ..models.schemas import QueueParameters, QueueMetrics, MathStep

def compute_mmc_metrics(params: QueueParameters) -> QueueMetrics:
    lam = float(params.lambda_rate)
    mu = float(params.mu_rate)
    c = int(params.c_servers)

    offered_load = lam / mu
    total_capacity = c * mu
    rho = lam / total_capacity
    rho_percent = rho * 100.0

    min_servers_needed = math.floor(lam / mu) + 1

    if rho >= 1.0:
        deficit = lam - total_capacity
        math_steps = [
            MathStep(
                name="Offered Load (Traffic Demand)",
                symbol="a",
                formula_latex=r"a = \frac{\lambda}{\mu}",
                substitution_latex=rf"a = \frac{{{lam:.2f}}}{{{mu:.2f}}} = {offered_load:.3f}",
                result_formatted=f"{offered_load:.3f} Erlangs",
                explanation="The average workload offered to the system in units of server-hours per hour."
            ),
            MathStep(
                name="Traffic Intensity / Server Utilization",
                symbol=r"\rho",
                formula_latex=r"\rho = \frac{\lambda}{c \cdot \mu} = \frac{a}{c}",
                substitution_latex=rf"\rho = \frac{{{lam:.2f}}}{{{c} \cdot {mu:.2f}}} = \frac{{{lam:.2f}}}{{{total_capacity:.2f}}} = {rho:.4f}",
                result_formatted=f"{rho:.4f} ({rho_percent:.1f}%)",
                explanation=f"Traffic intensity must strictly satisfy rho < 1 for steady-state equilibrium. Here rho >= 1, meaning arrival demand exceeds total service capacity ({lam:.2f} >= {total_capacity:.2f})."
            ),
            MathStep(
                name="Stability Condition & Resource Deficit",
                symbol=r"\Delta_{capacity}",
                formula_latex=r"\Delta = \lambda - c\mu",
                substitution_latex=rf"\Delta = {lam:.2f} - ({c} \times {mu:.2f}) = +{deficit:.2f}\text{{ cust/hr}}",
                result_formatted=f"+{deficit:.2f} customers/hr deficit",
                explanation=f"The queue is unbounded (transient explosion). Queue length grows indefinitely at an average rate of {deficit:.2f} customers per hour. Minimum {min_servers_needed} servers are required to restore stability."
            )
        ]
        return QueueMetrics(
            lambda_rate=lam,
            mu_rate=mu,
            c_servers=c,
            offered_load=round(offered_load, 4),
            total_capacity=round(total_capacity, 4),
            traffic_intensity=round(rho, 4),
            traffic_intensity_percent=round(rho_percent, 2),
            is_stable=False,
            status="UNSTABLE",
            p0=None,
            erlang_c=None,
            lq=None,
            l=None,
            wq_hours=None,
            wq_minutes=None,
            w_hours=None,
            w_minutes=None,
            throughput=round(total_capacity, 4),
            min_servers_needed=min_servers_needed,
            deficit_rate=round(deficit, 4),
            stability_message=f"UNSTABLE SYSTEM: Demand ({lam:.1f} /hr) exceeds aggregate capacity ({total_capacity:.1f} /hr). Queue grows at ~{deficit:.1f} cust/hr without bounds. Minimum {min_servers_needed} counters needed.",
            math_steps=math_steps
        )

    # Calculate P0 iteratively to avoid factorial / power overflow for large c:
    # P0 = [ sum_{n=0}^{c-1} a^n/n! + (a^c / c!) * (1 / (1 - rho)) ]^(-1)
    sum_terms = 1.0
    term = 1.0
    for n in range(1, c):
        term *= offered_load / n
        sum_terms += term

    a_c_over_c_fact = term * (offered_load / c)
    last_term = a_c_over_c_fact / (1.0 - rho)
    p0 = 1.0 / (sum_terms + last_term)

    # Erlang C probability of delay P_C = P(W > 0)
    erlang_c = p0 * last_term
    erlang_c = max(0.0, min(1.0, erlang_c))

    # Average queue length Lq
    lq = (erlang_c * rho) / (1.0 - rho)

    # Average waiting time in queue Wq (hours) and minutes
    wq_hours = lq / lam if lam > 0 else 0.0
    wq_minutes = wq_hours * 60.0

    # Average total time in system W (hours) and minutes
    w_hours = wq_hours + (1.0 / mu)
    w_minutes = w_hours * 60.0

    # Average customers in system L (Little's Law: L = lambda * W = Lq + a)
    l = lq + offered_load

    throughput = lam

    # Determine qualitative status
    if rho < 0.70:
        status = "STABLE"
    elif rho < 0.85:
        status = "HIGH_LOAD"
    else:
        status = "CRITICAL_CONGESTION"

    math_steps = [
        MathStep(
            name="Offered Load (Traffic Demand)",
            symbol="a",
            formula_latex=r"a = \frac{\lambda}{\mu}",
            substitution_latex=rf"a = \frac{{{lam:.2f}}}{{{mu:.2f}}} = {offered_load:.3f}",
            result_formatted=f"{offered_load:.3f} Erlangs",
            explanation="The total volume of work arriving per unit time, expressed in units of server workload."
        ),
        MathStep(
            name="Traffic Intensity / Server Utilization",
            symbol=r"\rho",
            formula_latex=r"\rho = \frac{\lambda}{c \cdot \mu} = \frac{a}{c}",
            substitution_latex=rf"\rho = \frac{{{lam:.2f}}}{{{c} \cdot {mu:.2f}}} = \frac{{{lam:.2f}}}{{{total_capacity:.2f}}} = {rho:.4f}",
            result_formatted=f"{rho:.4f} ({rho_percent:.1f}%)",
            explanation=f"Each server is busy on average {rho_percent:.1f}% of the time. Because rho < 1, the system is ergodic and possesses a unique stationary distribution."
        ),
        MathStep(
            name="Probability of System Idle / Empty",
            symbol="P_0",
            formula_latex=r"P_0 = \left[ \sum_{n=0}^{c-1} \frac{a^n}{n!} + \frac{a^c}{c!} \frac{1}{1-\rho} \right]^{-1}",
            substitution_latex=rf"P_0 = \left[ {sum_terms:.3f} + \frac{{{offered_load:.2f}^{{{c}}}}}{{{c}!}} \frac{{1}}{{1 - {rho:.3f}}} \right]^{{-1}} = {p0:.4f}",
            result_formatted=f"{p0:.4f} ({p0*100:.2f}%)",
            explanation=f"The steady-state probability that zero customers are in the facility and all {c} counters are idle."
        ),
        MathStep(
            name="Erlang C Delay Probability (Queueing Probability)",
            symbol=r"P(W > 0) \equiv C(c, a)",
            formula_latex=r"P(W > 0) = \frac{ \frac{a^c}{c!} \frac{1}{1-\rho} }{ \sum_{n=0}^{c-1}\frac{a^n}{n!} + \frac{a^c}{c!} \frac{1}{1-\rho} } = P_0 \cdot \frac{a^c}{c!(1-\rho)}",
            substitution_latex=rf"P(W > 0) = {p0:.4f} \times \frac{{{offered_load:.3f}^{{{c}}}}}{{{c}!(1 - {rho:.3f})}} = {erlang_c:.4f}",
            result_formatted=f"{erlang_c:.4f} ({erlang_c*100:.1f}%)",
            explanation=f"Probability that an arriving customer finds all {c} counters occupied and must join the waiting queue."
        ),
        MathStep(
            name="Average Queue Length",
            symbol="L_q",
            formula_latex=r"L_q = \frac{P(W > 0) \cdot \rho}{1 - \rho}",
            substitution_latex=rf"L_q = \frac{{{erlang_c:.4f} \times {rho:.4f}}}{{1 - {rho:.4f}}} = {lq:.3f}",
            result_formatted=f"{lq:.2f} customers",
            explanation="The expected number of customers waiting in line (excluding those currently in service)."
        ),
        MathStep(
            name="Average Waiting Time in Queue (Little's Law)",
            symbol="W_q",
            formula_latex=r"W_q = \frac{L_q}{\lambda}",
            substitution_latex=rf"W_q = \frac{{{lq:.3f}}}{{{lam:.2f}}} = {wq_hours:.4f}\text{{ hrs}} = {wq_minutes:.2f}\text{{ mins}}",
            result_formatted=f"{wq_minutes:.2f} minutes ({wq_hours*3600:.1f} sec)",
            explanation="By Little's Law (L = lambda * W), the average duration a customer waits before counter service starts."
        ),
        MathStep(
            name="Average Total Time in Facility & Customers in System",
            symbol="W, L",
            formula_latex=r"W = W_q + \frac{1}{\mu}, \quad L = \lambda \cdot W = L_q + a",
            substitution_latex=rf"W = {wq_minutes:.2f} + {60.0/mu:.2f} = {w_minutes:.2f}\text{{ mins}}, \quad L = {lq:.2f} + {offered_load:.2f} = {l:.2f}",
            result_formatted=f"W = {w_minutes:.2f} min, L = {l:.2f} cust",
            explanation=f"Mean service time is {60.0/mu:.1f} minutes per customer. Total time spent waiting and being served is {w_minutes:.2f} minutes."
        )
    ]

    stability_message = f"STABLE SYSTEM: Demand ({lam:.1f} /hr) is within capacity ({total_capacity:.1f} /hr). Utilization is {rho_percent:.1f}%."

    return QueueMetrics(
        lambda_rate=lam,
        mu_rate=mu,
        c_servers=c,
        offered_load=round(offered_load, 4),
        total_capacity=round(total_capacity, 4),
        traffic_intensity=round(rho, 4),
        traffic_intensity_percent=round(rho_percent, 2),
        is_stable=True,
        status=status,
        p0=round(p0, 5),
        erlang_c=round(erlang_c, 5),
        lq=round(lq, 4),
        l=round(l, 4),
        wq_hours=round(wq_hours, 6),
        wq_minutes=round(wq_minutes, 3),
        w_hours=round(w_hours, 6),
        w_minutes=round(w_minutes, 3),
        throughput=round(throughput, 4),
        min_servers_needed=min_servers_needed,
        deficit_rate=0.0,
        stability_message=stability_message,
        math_steps=math_steps
    )
