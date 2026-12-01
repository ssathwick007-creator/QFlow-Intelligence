import {
  QueueParameters,
  QueueMetrics,
  MathStep,
  LinearAlgebraAllocationRequest,
  LinearAlgebraAllocationResponse
} from '../types/queue';

/**
 * Deterministic seeded PRNG (Mulberry32) so simulation runs with a fixed seed
 * are genuinely reproducible in the browser.
 */
export function createSeededRng(seed: number): () => number {
  let state = (seed | 0) || 42;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function calculateLocalMMC(params: QueueParameters): QueueMetrics {
  const lam = params.lambda_rate;
  const mu = params.mu_rate;
  const c = params.c_servers;

  const offered_load = lam / mu;
  const total_capacity = c * mu;
  const rho = lam / total_capacity;
  const rho_percent = rho * 100.0;
  const min_servers_needed = Math.floor(lam / mu) + 1;

  if (rho >= 1.0) {
    const deficit = lam - total_capacity;
    return {
      lambda_rate: lam,
      mu_rate: mu,
      c_servers: c,
      offered_load: Number(offered_load.toFixed(4)),
      total_capacity: Number(total_capacity.toFixed(4)),
      traffic_intensity: Number(rho.toFixed(4)),
      traffic_intensity_percent: Number(rho_percent.toFixed(2)),
      is_stable: false,
      status: 'UNSTABLE',
      p0: null,
      erlang_c: null,
      lq: null,
      l: null,
      wq_hours: null,
      wq_minutes: null,
      w_hours: null,
      w_minutes: null,
      throughput: Number(total_capacity.toFixed(4)),
      min_servers_needed,
      deficit_rate: Number(deficit.toFixed(4)),
      stability_message: `UNSTABLE SYSTEM: Demand (${lam.toFixed(1)} /hr) exceeds aggregate capacity (${total_capacity.toFixed(1)} /hr). Queue expands continuously. Minimum ${min_servers_needed} counters needed.`,
      math_steps: [
        {
          name: "Offered Load (Traffic Demand)",
          symbol: "a",
          formula_latex: "a = \\frac{\\lambda}{\\mu}",
          substitution_latex: `a = \\frac{${lam.toFixed(2)}}{${mu.toFixed(2)}} = ${offered_load.toFixed(3)}`,
          result_formatted: `${offered_load.toFixed(3)} Erlangs`,
          explanation: "Average workload offered to the system in units of server-hours per hour."
        },
        {
          name: "Traffic Intensity / Server Utilization",
          symbol: "\\rho",
          formula_latex: "\\rho = \\frac{\\lambda}{c \\cdot \\mu} = \\frac{a}{c}",
          substitution_latex: `\\rho = \\frac{${lam.toFixed(2)}}{${c} \\cdot ${mu.toFixed(2)}} = ${rho.toFixed(4)}`,
          result_formatted: `${rho.toFixed(4)} (${rho_percent.toFixed(1)}%)`,
          explanation: `System requires rho < 1 for stationary equilibrium. Here demand exceeds aggregate service capacity.`
        },
        {
          name: "Stability Violation & Resource Deficit",
          symbol: "\\Delta_{capacity}",
          formula_latex: "\\Delta = \\lambda - c\\mu",
          substitution_latex: `\\Delta = ${lam.toFixed(2)} - (${c} \\times ${mu.toFixed(2)}) = +${deficit.toFixed(2)} \\text{ cust/hr}`,
          result_formatted: `+${deficit.toFixed(2)} customers/hr deficit`,
          explanation: `Queue length grows unbounded. Minimum ${min_servers_needed} servers are strictly necessary to restore balance.`
        }
      ]
    };
  }

  // Calculate P0 iteratively to avoid factorial / power overflow for large c
  let sum_terms = 1.0;
  let term = 1.0;
  for (let n = 1; n < c; n++) {
    term *= offered_load / n;
    sum_terms += term;
  }
  const a_c_over_c_fact = term * (offered_load / c);
  const last_term = a_c_over_c_fact / (1.0 - rho);
  const p0 = 1.0 / (sum_terms + last_term);

  // Erlang C
  const erlang_c = Math.min(1.0, Math.max(0.0, p0 * last_term));

  // Lq
  const lq = (erlang_c * rho) / (1.0 - rho);

  // Wq (hours & minutes)
  const wq_hours = lam > 0 ? lq / lam : 0.0;
  const wq_minutes = wq_hours * 60.0;

  // W (hours & minutes)
  const w_hours = wq_hours + (1.0 / mu);
  const w_minutes = w_hours * 60.0;

  // L
  const l = lq + offered_load;

  let status: 'STABLE' | 'HIGH_LOAD' | 'CRITICAL_CONGESTION' = 'STABLE';
  if (rho >= 0.85) status = 'CRITICAL_CONGESTION';
  else if (rho >= 0.70) status = 'HIGH_LOAD';

  const math_steps: MathStep[] = [
    {
      name: "Offered Load (Traffic Demand)",
      symbol: "a",
      formula_latex: "a = \\frac{\\lambda}{\\mu}",
      substitution_latex: `a = \\frac{${lam.toFixed(2)}}{${mu.toFixed(2)}} = ${offered_load.toFixed(3)}`,
      result_formatted: `${offered_load.toFixed(3)} Erlangs`,
      explanation: "Total volume of work arriving per unit time, expressed in units of server workload."
    },
    {
      name: "Traffic Intensity / Server Utilization",
      symbol: "\\rho",
      formula_latex: "\\rho = \\frac{\\lambda}{c \\cdot \\mu} = \\frac{a}{c}",
      substitution_latex: `\\rho = \\frac{${lam.toFixed(2)}}{${c} \\cdot ${mu.toFixed(2)}} = ${rho.toFixed(4)}`,
      result_formatted: `${rho.toFixed(4)} (${rho_percent.toFixed(1)}%)`,
      explanation: `Each counter is occupied on average ${rho_percent.toFixed(1)}% of the time. The ergodic condition rho < 1 is satisfied.`
    },
    {
      name: "Probability of System Idle / Empty",
      symbol: "P_0",
      formula_latex: "P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{a^n}{n!} + \\frac{a^c}{c!} \\frac{1}{1-\\rho} \\right]^{-1}",
      substitution_latex: `P_0 = \\left[ ${sum_terms.toFixed(3)} + \\frac{${offered_load.toFixed(2)}^{${c}}}{${c}!} \\frac{1}{1 - ${rho.toFixed(3)}} \\right]^{-1} = ${p0.toFixed(4)}`,
      result_formatted: `${p0.toFixed(4)} (${(p0 * 100).toFixed(2)}%)`,
      explanation: `The steady-state probability that zero customers are in the facility and all ${c} counters are idle.`
    },
    {
      name: "Erlang C Delay Probability",
      symbol: "P(W > 0)",
      formula_latex: "P(W > 0) = P_0 \\cdot \\frac{a^c}{c!(1-\\rho)}",
      substitution_latex: `P(W > 0) = ${p0.toFixed(4)} \\times \\frac{${offered_load.toFixed(3)}^{${c}}}{${c}!(1 - ${rho.toFixed(3)})} = ${erlang_c.toFixed(4)}`,
      result_formatted: `${erlang_c.toFixed(4)} (${(erlang_c * 100).toFixed(1)}%)`,
      explanation: `Probability that an arriving customer finds all ${c} counters occupied and must wait in the queue.`
    },
    {
      name: "Average Queue Length",
      symbol: "L_q",
      formula_latex: "L_q = \\frac{P(W > 0) \\cdot \\rho}{1 - \\rho}",
      substitution_latex: `L_q = \\frac{${erlang_c.toFixed(4)} \\times ${rho.toFixed(4)}}{1 - ${rho.toFixed(4)}} = ${lq.toFixed(3)}`,
      result_formatted: `${lq.toFixed(2)} customers`,
      explanation: "Expected number of customers waiting in line (excluding those currently in service)."
    },
    {
      name: "Average Waiting Time in Queue (Little's Law)",
      symbol: "W_q",
      formula_latex: "W_q = \\frac{L_q}{\\lambda}",
      substitution_latex: `W_q = \\frac{${lq.toFixed(3)}}{${lam.toFixed(2)}} = ${wq_hours.toFixed(4)} \\text{ hrs} = ${wq_minutes.toFixed(2)} \\text{ mins}`,
      result_formatted: `${wq_minutes.toFixed(2)} minutes (${(wq_hours * 3600).toFixed(1)} sec)`,
      explanation: "By Little's Law (L_q = lambda * W_q), the average duration a customer waits before counter service starts."
    },
    {
      name: "Average Total Time in System & Total Count",
      symbol: "W, L",
      formula_latex: "W = W_q + \\frac{1}{\\mu}, \\quad L = \\lambda \\cdot W",
      substitution_latex: `W = ${wq_minutes.toFixed(2)} + ${(60.0 / mu).toFixed(2)} = ${w_minutes.toFixed(2)} \\text{ mins}, \\quad L = ${l.toFixed(2)}`,
      result_formatted: `W = ${w_minutes.toFixed(2)} min, L = ${l.toFixed(2)} cust`,
      explanation: `Average service time is ${(60.0 / mu).toFixed(1)} minutes. Total facility presence time is ${w_minutes.toFixed(2)} minutes.`
    }
  ];

  return {
    lambda_rate: lam,
    mu_rate: mu,
    c_servers: c,
    offered_load: Number(offered_load.toFixed(4)),
    total_capacity: Number(total_capacity.toFixed(4)),
    traffic_intensity: Number(rho.toFixed(4)),
    traffic_intensity_percent: Number(rho_percent.toFixed(2)),
    is_stable: true,
    status,
    p0: Number(p0.toFixed(5)),
    erlang_c: Number(erlang_c.toFixed(5)),
    lq: Number(lq.toFixed(4)),
    l: Number(l.toFixed(4)),
    wq_hours: Number(wq_hours.toFixed(6)),
    wq_minutes: Number(wq_minutes.toFixed(3)),
    w_hours: Number(w_hours.toFixed(6)),
    w_minutes: Number(w_minutes.toFixed(3)),
    throughput: Number(lam.toFixed(4)),
    min_servers_needed,
    deficit_rate: 0.0,
    stability_message: `STABLE SYSTEM: Demand (${lam.toFixed(1)} /hr) is within capacity (${total_capacity.toFixed(1)} /hr). Utilization is ${rho_percent.toFixed(1)}%.`,
    math_steps
  };
}

/**
 * Client-side integer allocation fallback if backend MILP is unreachable.
 * Greedily adds the most cost-effective counter reducing unmet demand until Ax >= d or bounds hit.
 */
export function solveLinearAllocationFallback(
  req: LinearAlgebraAllocationRequest
): LinearAlgebraAllocationResponse {
  const A = req.capacity_matrix;
  const d = req.demand_vector;
  const c = req.cost_per_counter_vector;
  const m = d.length;
  const n = A[0]?.length ?? 0;
  const ub = req.max_counters_per_type && req.max_counters_per_type.length === n
    ? req.max_counters_per_type
    : Array(n).fill(30);

  const x = Array(n).fill(0);
  const provided = Array(m).fill(0);

  for (let iter = 0; iter < 200; iter++) {
    const deficits = d.map((di, i) => Math.max(0, di - provided[i]));
    if (deficits.every((val) => val <= 1e-5)) break;

    let bestCol = -1;
    let bestScore = -1;
    for (let j = 0; j < n; j++) {
      if (x[j] >= ub[j]) continue;
      let reduction = 0;
      for (let i = 0; i < m; i++) {
        reduction += Math.min(deficits[i], A[i][j]);
      }
      const score = reduction / Math.max(0.01, c[j]);
      if (score > bestScore) {
        bestScore = score;
        bestCol = j;
      }
    }
    if (bestCol === -1 || bestScore <= 0) break;
    x[bestCol] += 1;
    for (let i = 0; i < m; i++) {
      provided[i] += A[i][bestCol];
    }
  }

  const slack = provided.map((p, i) => Number((p - d[i]).toFixed(2)));
  const totalCost = x.reduce((acc, xj, j) => acc + xj * (c[j] ?? 0), 0);

  return {
    allocation_vector: x,
    provided_capacity_vector: provided.map((p) => Number(p.toFixed(2))),
    demand_vector: d.map((v) => Number(v.toFixed(2))),
    slack_vector: slack,
    is_all_demand_satisfied: slack.every((s) => s >= -1e-5),
    total_cost: Number(totalCost.toFixed(2)),
    matrix_rank: Math.min(m, n),
    matrix_shape: [m, n],
    condition_number: null,
    mathematical_derivation: 'Computed via client-side greedy feasibility fallback (connect FastAPI backend for exact SciPy MILP solution).'
  };
}
