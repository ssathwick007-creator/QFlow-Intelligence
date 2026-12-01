import io
import csv
from datetime import datetime
from typing import List, Dict, Any, Optional
from ..models.schemas import QueueParameters, QueueMetrics, OptimizerResult, AuditReportData
from ..analytics.insights import generate_system_insights

def generate_audit_report(
    scenario_title: str,
    params: QueueParameters,
    metrics: QueueMetrics,
    optimizer_result: Optional[OptimizerResult] = None
) -> AuditReportData:
    insights = generate_system_insights(metrics)
    
    operational_risks = []
    action_items = []

    if not metrics.is_stable:
        operational_risks.append("System in active mathematical overload. Queue will continuously expand.")
        operational_risks.append(f"Capacity deficit of {metrics.deficit_rate:.1f} customers per hour.")
        action_items.append(f"Deploy at least {metrics.min_servers_needed - metrics.c_servers} more counters immediately.")
    elif metrics.traffic_intensity_percent >= 85.0:
        operational_risks.append(f"Operating at {metrics.traffic_intensity_percent:.1f}% utilization creates extreme vulnerability to traffic bursts.")
        operational_risks.append(f"Average wait time is {metrics.wq_minutes:.2f} mins; 95th percentile wait may exceed 2.5x mean.")
        action_items.append("Consider activating a flexible reserve counter during peak arrival windows.")
    else:
        action_items.append("Maintain active monitoring of arrival rates and periodic counter load balancing.")

    if optimizer_result and optimizer_result.recommended_counters != metrics.c_servers:
        action_items.append(
            f"Implement optimizer recommendation: Adjust counter count to {optimizer_result.recommended_counters} "
            f"to achieve target performance."
        )

    status_label = metrics.status.replace("_", " ").title()
    exec_summary = (
        f"Operational evaluation of '{scenario_title}' at arrival rate λ = {params.lambda_rate:.1f}/hr, "
        f"service rate μ = {params.mu_rate:.1f}/hr/counter with c = {params.c_servers} active channels. "
        f"System state is {status_label} with traffic intensity ρ = {metrics.traffic_intensity_percent:.1f}%. "
    )
    if metrics.is_stable:
        exec_summary += (
            f"Expected average queue delay is {metrics.wq_minutes:.2f} minutes (Lq = {metrics.lq:.2f} customers waiting). "
            f"Total throughput is {metrics.throughput:.1f} customers/hr."
        )
    else:
        exec_summary += (
            f"Demand exceeds total capacity. System requires at least {metrics.min_servers_needed} counters."
        )

    return AuditReportData(
        report_id=f"QFLOW-{int(datetime.now().timestamp())}",
        timestamp=datetime.now().isoformat(),
        scenario_title=scenario_title,
        parameters=params,
        metrics=metrics,
        optimizer_result=optimizer_result,
        executive_summary=exec_summary,
        operational_risks=operational_risks,
        action_items=action_items
    )

def generate_csv_export(metrics: QueueMetrics, optimizer_result: Optional[OptimizerResult] = None) -> str:
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["QFLOW INTELLIGENCE - AUDIT & SIMULATION REPORT"])
    writer.writerow(["Generated At", datetime.now().strftime("%Y-%m-%d %H:%M:%S")])
    writer.writerow([])

    writer.writerow(["PRIMARY QUEUE PARAMETERS"])
    writer.writerow(["Parameter", "Symbol", "Value", "Unit"])
    writer.writerow(["Arrival Rate", "lambda", metrics.lambda_rate, "customers/hour"])
    writer.writerow(["Service Rate per Counter", "mu", metrics.mu_rate, "customers/hour/counter"])
    writer.writerow(["Active Service Counters", "c", metrics.c_servers, "counters"])
    writer.writerow(["Offered Load", "a", metrics.offered_load, "Erlangs"])
    writer.writerow(["Total Service Capacity", "c * mu", metrics.total_capacity, "customers/hour"])
    writer.writerow(["Traffic Intensity / Utilization", "rho", f"{metrics.traffic_intensity_percent:.2f}%", "%"])
    writer.writerow(["System Stability", "-", "STABLE" if metrics.is_stable else "UNSTABLE", "-"])
    writer.writerow([])

    writer.writerow(["STEADY-STATE METRICS (M/M/c)"])
    writer.writerow(["Metric", "Symbol", "Calculated Value", "Unit"])
    writer.writerow(["Empty System Probability", "P_0", f"{metrics.p0 * 100:.2f}%" if metrics.p0 is not None else "N/A", "%"])
    writer.writerow(["Erlang C Delay Probability", "P(W > 0)", f"{metrics.erlang_c * 100:.2f}%" if metrics.erlang_c is not None else "N/A", "%"])
    writer.writerow(["Average Queue Length", "L_q", f"{metrics.lq:.2f}" if metrics.lq is not None else "N/A", "customers"])
    writer.writerow(["Average Waiting Time in Queue", "W_q", f"{metrics.wq_minutes:.2f}" if metrics.wq_minutes is not None else "N/A", "minutes"])
    writer.writerow(["Average System Total Time", "W", f"{metrics.w_minutes:.2f}" if metrics.w_minutes is not None else "N/A", "minutes"])
    writer.writerow(["Average Customers in System", "L", f"{metrics.l:.2f}" if metrics.l is not None else "N/A", "customers"])
    writer.writerow(["Total System Throughput", "gamma", f"{metrics.throughput:.2f}", "customers/hour"])
    writer.writerow([])

    if optimizer_result:
        writer.writerow(["RESOURCE OPTIMIZATION EVALUATION TABLE"])
        writer.writerow(["Counters (c)", "Stable?", "Utilization (%)", "Avg Wait (mins)", "Queue (L_q)", "Server Cost ($/hr)", "Waiting Cost ($/hr)", "Total Cost ($/hr)", "Feasible?"])
        for row in optimizer_result.evaluations:
            writer.writerow([
                row.servers,
                "YES" if row.is_stable else "NO",
                f"{row.utilization_percent:.1f}%",
                f"{row.wq_minutes:.2f}" if row.wq_minutes is not None else "UNSTABLE",
                f"{row.lq:.2f}" if row.lq is not None else "UNSTABLE",
                f"${row.cost_servers_per_hour:.2f}",
                f"${row.cost_waiting_per_hour:.2f}" if row.cost_waiting_per_hour is not None else "N/A",
                f"${row.total_cost_per_hour:.2f}" if row.total_cost_per_hour is not None else "N/A",
                "YES" if row.is_feasible else "NO"
            ])
        writer.writerow([])
        writer.writerow(["OPTIMIZER RECOMMENDATION"])
        writer.writerow(["Current Counters", optimizer_result.current_counters])
        writer.writerow(["Recommended Counters", optimizer_result.recommended_counters])
        writer.writerow(["Waiting Time Reduction", f"{optimizer_result.waiting_time_reduction_percent:.1f}%"])
        writer.writerow(["Queue Length Reduction", f"{optimizer_result.queue_length_reduction_percent:.1f}%"])

    return output.getvalue()
