# QFlow Intelligence

> **Tagline:** Predict congestion. Optimize resources. Improve flow.  
> **Capstone Project:** Probability and Linear Algebra Applied to Operations Intelligence

---

## 1. Product Overview

**QFlow Intelligence** is a predictive queue analytics and dynamic resource optimization platform engineered for complex operational environments such as hospitals, commercial banks, public service centres, airport screening, and retail operations.

The platform answers five fundamental operational questions:
1. **How congested is the service environment?** (Traffic intensity $\rho$, Erlang C delay probability $P(W > 0)$)
2. **How long are customers expected to wait?** (Little's Law queue delay $W_q$ and total system presence $W$)
3. **When is the system likely to become overloaded?** (Transient explosion warning when $\lambda \ge c\mu$ with customer deficit rate)
4. **How many service counters should be active?** (Mathematical integer optimization balancing SLA targets and staff costs)
5. **How much improvement can be achieved through optimized allocation?** (Side-by-side delta benchmarks with exact percentage improvements)

---

## 2. Mathematical Foundations

### Part 1: Probability & Queueing Theory ($M/M/c$ Model)
- **Arrival Process:** Poisson process with rate $\lambda > 0$, interarrival times $\tau \sim \text{Exp}(\lambda)$.
- **Service Process:** $c \ge 1$ identical parallel counters, service times $S \sim \text{Exp}(\mu)$.
- **Discipline:** First-Come, First-Served (FCFS) with infinite waiting room.
- **Traffic Intensity:**
  $$\rho = \frac{\lambda}{c \mu}$$
  *(Stability condition strictly requires $\rho < 1$)*
- **Normalizing Constant ($P_0$):**
  $$P_0 = \left[ \sum_{n=0}^{c-1} \frac{(\lambda / \mu)^n}{n!} + \frac{(\lambda / \mu)^c}{c!} \cdot \frac{1}{1 - \rho} \right]^{-1}$$
- **Erlang C Delay Probability:**
  $$P(W > 0) = P_0 \cdot \frac{(\lambda / \mu)^c}{c!(1 - \rho)}$$
- **Expected Queue Length ($L_q$):**
  $$L_q = \frac{P(W > 0) \cdot \rho}{1 - \rho}$$
- **Little's Law:**
  $$W_q = \frac{L_q}{\lambda}, \quad W = W_q + \frac{1}{\mu}, \quad L = \lambda W = L_q + \frac{\lambda}{\mu}$$

### Part 2: Linear Algebra Resource Allocation Formulation
- **Demand Vector:** $\mathbf{d} = [d_1, d_2, \dots, d_m]^T \in \mathbb{R}_{> 0}^m$
- **Resource Allocation Vector:** $\mathbf{x} = [x_1, x_2, \dots, x_n]^T \in \mathbb{Z}_{\ge 0}^n$
- **Capacity Matrix:** $\mathbf{A} \in \mathbb{R}_{\ge 0}^{m \times n}$ where $A_{ij}$ is the service capacity provided by counter type $j$ for department $i$.
- **Linear Feasibility Condition:**
  $$\mathbf{A} \mathbf{x} \ge \mathbf{d}$$
- **Mixed Integer Linear Program (MILP):**
  $$\min \mathbf{c}^T \mathbf{x} \quad \text{subject to } \mathbf{A} \mathbf{x} \ge \mathbf{d}, \quad 0 \le x_j \le x_j^{\max}$$

---

## 3. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons, Framer Motion.
- **Backend:** Python 3.13, FastAPI, NumPy, SciPy (scipy.optimize.milp), Uvicorn, Pydantic.
- **Architecture:** Decoupled REST API with in-memory resilient fallback calculations.

---

## 4. Application Modules

1. **Overview Dashboard:** 8 derived live KPIs, system health status, channel workload distribution, contextual mathematical insights, optimization summary.
2. **Live Simulation:** Discrete-Event Simulator (DES) with animated FIFO waiting line, counter progress bars, speed controls (1x, 2x, 5x, 10x), step forward, and statistical convergence comparison against theoretical M/M/c values.
3. **Queue Analytics (Probability Engine):** Parameter input ($\lambda, \mu, c$), Erlang C computation, Little's Law verification, and expandable step-by-step mathematical substitution.
4. **Resource Optimizer:** Evaluates candidate server allocations across SLA wait targets and cost functions (Mode A: Minimum Resource, Mode B: Balanced Efficiency).
5. **Scenario Lab:** Multi-scenario A/B testing with comparative bar charts and performance takeaways.
6. **Mathematical Model Explorer:** Educational capstone walkthrough uniting probability concepts with linear algebra matrix inequality solvers.
7. **Audit Reports:** Printable executive audit briefing and downloadable CSV data export.

---

## 5. How to Run Locally

### Quick Launch (Single Command)
- **Windows CMD:** Double-click `start.bat`
- **PowerShell:** Run `./start.ps1`

### Manual Execution

#### 1. Backend Server
```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation available at: `http://127.0.0.1:8000/docs`

#### 2. Frontend Application
```bash
cd frontend
npm install
npm run devpyth  
```
Open application at: `http://127.0.0.1:5173`

#### 3. Running Mathematical Tests
```bash
cd backend
python -c "from tests.test_mmc import *; test_mm1_exact_values(); test_mm2_exact_values(); test_unstable_system(); test_capstone_sample_case(); print('All Tests Passed!')"
```
