/**
 * CPU Scheduling Simulator - Core Algorithms
 * Implements: FCFS, SJF (Non-Preemptive), Priority (Non-Preemptive), Round Robin
 * 
 * Each algorithm returns an object:
 * {
 *   timeline: [{ pid: string, start: number, end: number, isIdle: boolean }],
 *   processResults: [{ pid, arrivalTime, burstTime, priority, completionTime, turnaroundTime, waitingTime, responseTime }],
 *   metrics: {
 *     avgWaitingTime,
 *     avgTurnaroundTime,
 *     avgResponseTime,
 *     totalExecutionTime,
 *     cpuUtilization,
 *     throughput
 *   }
 * }
 */

/**
 * Deep clones processes to prevent mutation.
 * @param {Array} processes
 * @returns {Array}
 */
function cloneProcesses(processes) {
  return processes.map(p => ({
    pid: String(p.pid).trim(),
    arrivalTime: Number(p.arrivalTime),
    burstTime: Number(p.burstTime),
    priority: Number(p.priority)
  }));
}

/**
 * Computes standard metrics from process execution results.
 * @param {Array} processResults
 * @param {Array} timeline
 * @returns {Object}
 */
function computeMetrics(processResults, timeline) {
  const n = processResults.length;
  if (n === 0) {
    return {
      avgWaitingTime: 0,
      avgTurnaroundTime: 0,
      avgResponseTime: 0,
      totalExecutionTime: 0,
      cpuUtilization: 0,
      throughput: 0
    };
  }

  const totalWaitingTime = processResults.reduce((sum, p) => sum + p.waitingTime, 0);
  const totalTurnaroundTime = processResults.reduce((sum, p) => sum + p.turnaroundTime, 0);
  const totalResponseTime = processResults.reduce((sum, p) => sum + p.responseTime, 0);

  const totalExecutionTime = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
  const busyTime = timeline.reduce((sum, slice) => sum + (slice.isIdle ? 0 : (slice.end - slice.start)), 0);
  const cpuUtilization = totalExecutionTime > 0 ? (busyTime / totalExecutionTime) * 100 : 0;
  const throughput = totalExecutionTime > 0 ? (n / totalExecutionTime) : 0;

  return {
    avgWaitingTime: Number((totalWaitingTime / n).toFixed(2)),
    avgTurnaroundTime: Number((totalTurnaroundTime / n).toFixed(2)),
    avgResponseTime: Number((totalResponseTime / n).toFixed(2)),
    totalExecutionTime,
    cpuUtilization: Number(cpuUtilization.toFixed(2)),
    throughput: Number(throughput.toFixed(4))
  };
}

/**
 * First-Come, First-Served (FCFS) Scheduling
 * Rules:
 * - Execute processes strictly in order of arrival time.
 * - Tie-breaker: original input order / PID.
 * - Supports CPU idle time.
 */
export function scheduleFCFS(inputProcesses) {
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  // Sort by Arrival Time, then by natural order
  processes.sort((a, b) => a.arrivalTime - b.arrivalTime);

  let currentTime = 0;
  const timeline = [];
  const processResults = [];

  for (const proc of processes) {
    // If CPU is idle before this process arrives
    if (currentTime < proc.arrivalTime) {
      timeline.push({
        pid: 'IDLE',
        start: currentTime,
        end: proc.arrivalTime,
        isIdle: true
      });
      currentTime = proc.arrivalTime;
    }

    const start = currentTime;
    const end = start + proc.burstTime;
    currentTime = end;

    timeline.push({
      pid: proc.pid,
      start,
      end,
      isIdle: false
    });

    const completionTime = end;
    const turnaroundTime = completionTime - proc.arrivalTime;
    const waitingTime = turnaroundTime - proc.burstTime;
    const responseTime = start - proc.arrivalTime;

    processResults.push({
      pid: proc.pid,
      arrivalTime: proc.arrivalTime,
      burstTime: proc.burstTime,
      priority: proc.priority,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime
    });
  }

  return {
    timeline,
    processResults,
    metrics: computeMetrics(processResults, timeline)
  };
}

/**
 * Shortest Job First (SJF) - Non-Preemptive
 * Rules:
 * - Among all arrived, unfinished processes at currentTime, select the one with smallest Burst Time.
 * - Tie-breaker: Arrival Time, then PID.
 * - Supports CPU idle periods.
 */
export function scheduleSJF(inputProcesses) {
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  let currentTime = 0;
  const completed = [];
  const timeline = [];
  const uncompleted = [...processes];

  while (uncompleted.length > 0) {
    // Filter processes that have arrived by currentTime
    const available = uncompleted.filter(p => p.arrivalTime <= currentTime);

    if (available.length === 0) {
      // Find the next earliest arrival time
      const nextArrival = Math.min(...uncompleted.map(p => p.arrivalTime));
      timeline.push({
        pid: 'IDLE',
        start: currentTime,
        end: nextArrival,
        isIdle: true
      });
      currentTime = nextArrival;
      continue;
    }

    // Sort available by Burst Time, tie break by Arrival Time, then PID
    available.sort((a, b) => {
      if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const currentProc = available[0];
    const start = currentTime;
    const end = start + currentProc.burstTime;
    currentTime = end;

    timeline.push({
      pid: currentProc.pid,
      start,
      end,
      isIdle: false
    });

    const completionTime = end;
    const turnaroundTime = completionTime - currentProc.arrivalTime;
    const waitingTime = turnaroundTime - currentProc.burstTime;
    const responseTime = start - currentProc.arrivalTime;

    completed.push({
      pid: currentProc.pid,
      arrivalTime: currentProc.arrivalTime,
      burstTime: currentProc.burstTime,
      priority: currentProc.priority,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime
    });

    // Remove from uncompleted list
    const index = uncompleted.findIndex(p => p.pid === currentProc.pid);
    uncompleted.splice(index, 1);
  }

  return {
    timeline,
    processResults: completed,
    metrics: computeMetrics(completed, timeline)
  };
}

/**
 * Priority Scheduling - Non-Preemptive
 * Rules:
 * - Lower numerical value = Higher Priority (Standard OS convention, e.g. 1 is higher priority than 5).
 * - Select the highest priority arrived process.
 * - Tie-breaker: Arrival Time, then PID.
 * - Supports CPU idle periods.
 */
export function schedulePriority(inputProcesses) {
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  let currentTime = 0;
  const completed = [];
  const timeline = [];
  const uncompleted = [...processes];

  while (uncompleted.length > 0) {
    const available = uncompleted.filter(p => p.arrivalTime <= currentTime);

    if (available.length === 0) {
      const nextArrival = Math.min(...uncompleted.map(p => p.arrivalTime));
      timeline.push({
        pid: 'IDLE',
        start: currentTime,
        end: nextArrival,
        isIdle: true
      });
      currentTime = nextArrival;
      continue;
    }

    // Lowest priority number first, tie break by arrival time, then PID
    available.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const currentProc = available[0];
    const start = currentTime;
    const end = start + currentProc.burstTime;
    currentTime = end;

    timeline.push({
      pid: currentProc.pid,
      start,
      end,
      isIdle: false
    });

    const completionTime = end;
    const turnaroundTime = completionTime - currentProc.arrivalTime;
    const waitingTime = turnaroundTime - currentProc.burstTime;
    const responseTime = start - currentProc.arrivalTime;

    completed.push({
      pid: currentProc.pid,
      arrivalTime: currentProc.arrivalTime,
      burstTime: currentProc.burstTime,
      priority: currentProc.priority,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime
    });

    const index = uncompleted.findIndex(p => p.pid === currentProc.pid);
    uncompleted.splice(index, 1);
  }

  return {
    timeline,
    processResults: completed,
    metrics: computeMetrics(completed, timeline)
  };
}

/**
 * Round Robin (RR) Scheduling
 * Rules:
 * - Time Quantum `q` > 0.
 * - Processes are served in ready queue order.
 * - If process burst > q, it runs for q, and unfinished portion is added back to ready queue.
 * - Crucial order: Any new processes arriving while a process runs are inserted into ready queue BEFORE
 *   the unfinished currently running process is re-added.
 * - Tracks first CPU allocation for Response Time.
 */
export function scheduleRoundRobin(inputProcesses, timeQuantum = 2) {
  const quantum = Math.max(1, Number(timeQuantum) || 2);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  // Sort initially by Arrival Time
  processes.sort((a, b) => a.arrivalTime - b.arrivalTime);

  const remainingBurst = {};
  const firstStartTime = {};
  const completionTimeMap = {};

  processes.forEach(p => {
    remainingBurst[p.pid] = p.burstTime;
  });

  let currentTime = 0;
  const timeline = [];
  const readyQueue = [];
  const arrivedSet = new Set();
  let completedCount = 0;
  const n = processes.length;

  // Helper to enqueue all newly arrived processes up to time t
  const enqueueNewArrivals = (t) => {
    for (const p of processes) {
      if (!arrivedSet.has(p.pid) && p.arrivalTime <= t) {
        readyQueue.push(p.pid);
        arrivedSet.add(p.pid);
      }
    }
  };

  // Initial check at time 0
  enqueueNewArrivals(currentTime);

  while (completedCount < n) {
    if (readyQueue.length === 0) {
      // Find next arriving process that hasn't arrived yet
      const pending = processes.filter(p => !arrivedSet.has(p.pid));
      if (pending.length > 0) {
        const nextArrival = Math.min(...pending.map(p => p.arrivalTime));
        timeline.push({
          pid: 'IDLE',
          start: currentTime,
          end: nextArrival,
          isIdle: true
        });
        currentTime = nextArrival;
        enqueueNewArrivals(currentTime);
      }
      continue;
    }

    const currentPid = readyQueue.shift();
    const currentProc = processes.find(p => p.pid === currentPid);

    // Record first start time if not recorded
    if (firstStartTime[currentPid] === undefined) {
      firstStartTime[currentPid] = currentTime;
    }

    const executeTime = Math.min(quantum, remainingBurst[currentPid]);
    const start = currentTime;
    const end = start + executeTime;

    timeline.push({
      pid: currentPid,
      start,
      end,
      isIdle: false
    });

    currentTime = end;
    remainingBurst[currentPid] -= executeTime;

    // First: Check and enqueue any processes that arrived during this execution window
    enqueueNewArrivals(currentTime);

    // Second: If current process is still not finished, re-enqueue it
    if (remainingBurst[currentPid] > 0) {
      readyQueue.push(currentPid);
    } else {
      // Finished
      completionTimeMap[currentPid] = currentTime;
      completedCount++;
    }
  }

  // Merge adjacent identical slices in timeline if any (optional, but keep clean)
  const consolidatedTimeline = [];
  for (const slice of timeline) {
    if (
      consolidatedTimeline.length > 0 &&
      consolidatedTimeline[consolidatedTimeline.length - 1].pid === slice.pid &&
      consolidatedTimeline[consolidatedTimeline.length - 1].end === slice.start
    ) {
      consolidatedTimeline[consolidatedTimeline.length - 1].end = slice.end;
    } else {
      consolidatedTimeline.push({ ...slice });
    }
  }

  const processResults = processes.map(p => {
    const ct = completionTimeMap[p.pid];
    const tat = ct - p.arrivalTime;
    const wt = tat - p.burstTime;
    const rt = (firstStartTime[p.pid] !== undefined ? firstStartTime[p.pid] : ct) - p.arrivalTime;

    return {
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      completionTime: ct,
      turnaroundTime: tat,
      waitingTime: wt,
      responseTime: rt
    };
  });

  return {
    timeline: consolidatedTimeline,
    processResults,
    metrics: computeMetrics(processResults, consolidatedTimeline)
  };
}

/**
 * Universal runner to execute an algorithm by name.
 * @param {string} algorithmName - 'FCFS' | 'SJF' | 'PRIORITY' | 'RR'
 * @param {Array} processes
 * @param {number} timeQuantum
 */
export function runAlgorithm(algorithmName, processes, timeQuantum = 2) {
  switch (algorithmName.toUpperCase()) {
    case 'FCFS':
      return scheduleFCFS(processes);
    case 'SJF':
      return scheduleSJF(processes);
    case 'PRIORITY':
      return schedulePriority(processes);
    case 'RR':
    case 'ROUND_ROBIN':
      return scheduleRoundRobin(processes, timeQuantum);
    default:
      return scheduleFCFS(processes);
  }
}
