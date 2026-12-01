import heapq
import random
import math
from typing import List, Dict, Optional, Tuple
from ..models.schemas import (
    SimulationConfig,
    SimulationResult,
    CustomerEvent,
    CounterStat,
    SimulationTimeSeriesPoint,
    QueueParameters
)
from ..queueing.mmc import compute_mmc_metrics

class Event:
    ARRIVAL = 1
    DEPARTURE = 2

    def __init__(self, time: float, event_type: int, customer_id: int, counter_id: Optional[int] = None):
        self.time = time
        self.event_type = event_type
        self.customer_id = customer_id
        self.counter_id = counter_id

    def __lt__(self, other: "Event"):
        return self.time < other.time

def run_discrete_event_simulation(config: SimulationConfig) -> SimulationResult:
    if config.seed is not None:
        random.seed(config.seed)

    duration_min = float(config.duration_minutes)
    lam_per_min = config.lambda_rate / 60.0
    mu_per_min = config.mu_rate / 60.0
    c = config.c_servers

    event_queue: List[Event] = []
    current_time = 0.0

    # Counter states: counter_id -> busy until time, or None if idle
    counter_busy_until: List[Optional[float]] = [None] * c
    counter_customers_served: List[int] = [0] * c
    counter_total_busy_time: List[float] = [0.0] * c

    waiting_queue: List[Tuple[int, float]] = [] # (customer_id, arrival_time)
    
    # Customer tracking: customer_id -> dict with times
    customer_records: Dict[int, Dict] = {}

    # Sampling for time series
    sample_interval = max(0.5, duration_min / 120.0)
    next_sample_time = sample_interval
    time_series: List[SimulationTimeSeriesPoint] = []

    # Time-weighted metrics accumulators
    last_event_time = 0.0
    area_queue_length = 0.0
    area_in_service = 0.0

    cumulative_arrivals = 0
    cumulative_departures = 0

    # Initial snapshot at time 0
    time_series.append(SimulationTimeSeriesPoint(
        timestamp_minute=0.0,
        queue_length=0,
        active_in_service=0,
        total_in_system=0,
        cumulative_arrivals=0,
        cumulative_departures=0,
        instantaneous_waiting_time=0.0
    ))

    # Schedule first arrival
    first_interarrival = random.expovariate(lam_per_min) if config.poisson_arrivals else (1.0 / lam_per_min)
    heapq.heappush(event_queue, Event(first_interarrival, Event.ARRIVAL, customer_id=1))
    next_customer_id = 2

    while event_queue and current_time < duration_min:
        event = heapq.heappop(event_queue)
        event_time = event.time
        
        # Clip to duration if needed
        if event_time > duration_min:
            # Advance time to duration_min for area accumulation
            dt = duration_min - last_event_time
            if dt > 0:
                current_in_service = sum(1 for b in counter_busy_until if b is not None)
                area_queue_length += len(waiting_queue) * dt
                area_in_service += current_in_service * dt
                last_event_time = duration_min
            current_time = duration_min
            break

        # Accumulate time-weighted areas
        dt = event_time - last_event_time
        if dt > 0:
            current_in_service = sum(1 for b in counter_busy_until if b is not None)
            area_queue_length += len(waiting_queue) * dt
            area_in_service += current_in_service * dt
            last_event_time = event_time

        current_time = event_time

        # Check if periodic sample is due
        while next_sample_time <= current_time:
            in_service_count = sum(1 for b in counter_busy_until if b is not None)
            recent_wait = 0.0
            if waiting_queue:
                recent_wait = current_time - waiting_queue[0][1]
            time_series.append(SimulationTimeSeriesPoint(
                timestamp_minute=round(next_sample_time, 2),
                queue_length=len(waiting_queue),
                active_in_service=in_service_count,
                total_in_system=len(waiting_queue) + in_service_count,
                cumulative_arrivals=cumulative_arrivals,
                cumulative_departures=cumulative_departures,
                instantaneous_waiting_time=round(recent_wait, 2)
            ))
            next_sample_time += sample_interval

        if event.event_type == Event.ARRIVAL:
            cumulative_arrivals += 1
            cid = event.customer_id
            customer_records[cid] = {
                "customer_id": cid,
                "arrival_time": current_time,
                "service_start_time": None,
                "service_completion_time": None,
                "assigned_counter": None,
                "service_duration": 0.0
            }

            # Check for an idle counter (lowest indexed idle counter)
            idle_counter = None
            for idx in range(c):
                if counter_busy_until[idx] is None or counter_busy_until[idx] <= current_time:
                    idle_counter = idx
                    break

            if idle_counter is not None:
                # Immediate service
                serv_dur = random.expovariate(mu_per_min) if config.exponential_service else (1.0 / mu_per_min)
                completion_time = current_time + serv_dur
                counter_busy_until[idle_counter] = completion_time
                counter_total_busy_time[idle_counter] += max(0.0, min(duration_min, completion_time) - current_time)

                customer_records[cid]["service_start_time"] = current_time
                customer_records[cid]["service_completion_time"] = completion_time
                customer_records[cid]["assigned_counter"] = idle_counter + 1
                customer_records[cid]["service_duration"] = serv_dur

                heapq.heappush(event_queue, Event(completion_time, Event.DEPARTURE, cid, idle_counter))
            else:
                # All counters busy, join waiting line
                waiting_queue.append((cid, current_time))

            # Schedule next arrival
            next_inter = random.expovariate(lam_per_min) if config.poisson_arrivals else (1.0 / lam_per_min)
            heapq.heappush(event_queue, Event(current_time + next_inter, Event.ARRIVAL, customer_id=next_customer_id))
            next_customer_id += 1

        elif event.event_type == Event.DEPARTURE:
            cumulative_departures += 1
            counter_idx = event.counter_id
            counter_customers_served[counter_idx] += 1
            
            if waiting_queue:
                # Pop next customer from FIFO queue
                next_cid, arr_time = waiting_queue.pop(0)
                serv_dur = random.expovariate(mu_per_min) if config.exponential_service else (1.0 / mu_per_min)
                completion_time = current_time + serv_dur
                
                counter_busy_until[counter_idx] = completion_time
                counter_total_busy_time[counter_idx] += max(0.0, min(duration_min, completion_time) - current_time)

                customer_records[next_cid]["service_start_time"] = current_time
                customer_records[next_cid]["service_completion_time"] = completion_time
                customer_records[next_cid]["assigned_counter"] = counter_idx + 1
                customer_records[next_cid]["service_duration"] = serv_dur

                heapq.heappush(event_queue, Event(completion_time, Event.DEPARTURE, next_cid, counter_idx))
            else:
                # Counter becomes idle
                counter_busy_until[counter_idx] = None

    # Final wrap-up to duration_min
    if last_event_time < duration_min:
        dt = duration_min - last_event_time
        current_in_service = sum(1 for b in counter_busy_until if b is not None)
        area_queue_length += len(waiting_queue) * dt
        area_in_service += current_in_service * dt

    # Filter completed or started customers
    completed_events: List[CustomerEvent] = []
    waiting_times = []
    service_durations = []
    system_times = []

    for cid, rec in customer_records.items():
        if rec["service_start_time"] is not None:
            w_time = rec["service_start_time"] - rec["arrival_time"]
            s_dur = rec["service_duration"]
            tot_time = w_time + s_dur
            waiting_times.append(w_time)
            service_durations.append(s_dur)
            system_times.append(tot_time)

            if rec["service_completion_time"] is not None and rec["service_completion_time"] <= duration_min:
                completed_events.append(CustomerEvent(
                    customer_id=rec["customer_id"],
                    arrival_time=round(rec["arrival_time"], 2),
                    service_start_time=round(rec["service_start_time"], 2),
                    service_completion_time=round(rec["service_completion_time"], 2),
                    waiting_time=round(w_time, 2),
                    service_duration=round(s_dur, 2),
                    total_system_time=round(tot_time, 2),
                    assigned_counter=rec["assigned_counter"]
                ))

    # Compute counter stats
    counter_stats: List[CounterStat] = []
    total_busy_all = 0.0
    for idx in range(c):
        busy_t = min(duration_min, counter_total_busy_time[idx])
        util_pct = (busy_t / duration_min) * 100.0 if duration_min > 0 else 0.0
        idle_t = max(0.0, duration_min - busy_t)
        total_busy_all += busy_t
        counter_stats.append(CounterStat(
            counter_id=idx + 1,
            is_active=True,
            customers_served=counter_customers_served[idx],
            total_busy_time=round(busy_t, 2),
            utilization_percent=round(util_pct, 1),
            idle_time=round(idle_t, 2)
        ))

    overall_util_pct = (total_busy_all / (c * duration_min)) * 100.0 if duration_min > 0 else 0.0

    avg_wait = (sum(waiting_times) / len(waiting_times)) if waiting_times else 0.0
    avg_service = (sum(service_durations) / len(service_durations)) if service_durations else (60.0 / config.mu_rate)
    avg_sys_time = (sum(system_times) / len(system_times)) if system_times else avg_wait + avg_service
    avg_queue_len = (area_queue_length / duration_min) if duration_min > 0 else 0.0
    avg_sys_customers = ((area_queue_length + area_in_service) / duration_min) if duration_min > 0 else 0.0

    # Compute theoretical M/M/c metrics for direct comparison
    queue_params = QueueParameters(
        lambda_rate=config.lambda_rate,
        mu_rate=config.mu_rate,
        c_servers=config.c_servers
    )
    theoretical = compute_mmc_metrics(queue_params)

    # Sort recent events by arrival time descending, take top 40 for UI log
    recent_events = sorted(completed_events, key=lambda x: x.arrival_time, reverse=True)[:40]

    return SimulationResult(
        config=config,
        total_customers_arrived=cumulative_arrivals,
        total_customers_served=cumulative_departures,
        customers_still_waiting=len(waiting_queue),
        customers_in_service=sum(1 for b in counter_busy_until if b is not None),
        simulated_avg_waiting_time_minutes=round(avg_wait, 3),
        simulated_avg_service_time_minutes=round(avg_service, 3),
        simulated_avg_system_time_minutes=round(avg_sys_time, 3),
        simulated_avg_queue_length=round(avg_queue_len, 3),
        simulated_avg_system_customers=round(avg_sys_customers, 3),
        simulated_overall_utilization_percent=round(overall_util_pct, 1),
        theoretical_metrics=theoretical,
        counter_stats=counter_stats,
        time_series=time_series,
        recent_events=recent_events
    )
