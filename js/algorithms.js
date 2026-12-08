/**
 * CPU Scheduling Simulator - Core Algorithms
 * Implements:
 * - FCFS (Non-Preemptive)
 * - SJF (Non-Preemptive)
 * - SRTF (Preemptive SJF)
 * - Priority (Non-Preemptive)
 * - Priority Preemptive (with optional Aging)
 * - Round Robin (Preemptive)
 * - AI Adaptive (Dynamic multi-factor OS scheduler)
 *
 * All algorithms support optional `contextSwitchOverhead` (ms).
 */

function cloneProcesses(processes) {
  return processes.map(p => ({
    pid: String(p.pid).trim(),
    arrivalTime: Number(p.arrivalTime),
    burstTime: Number(p.burstTime),
    priority: Number(p.priority)
  }));
}

function computeMetrics(processResults, timeline) {
  const n = processResults.length;
  if (n === 0) {
    return {
      avgWaitingTime: 0,
      avgTurnaroundTime: 0,
      avgResponseTime: 0,
      totalExecutionTime: 0,
      cpuUtilization: 0,
      throughput: 0,
      contextSwitches: 0
    };
  }

  const totalWaitingTime = processResults.reduce((sum, p) => sum + p.waitingTime, 0);
  const totalTurnaroundTime = processResults.reduce((sum, p) => sum + p.turnaroundTime, 0);
  const totalResponseTime = processResults.reduce((sum, p) => sum + p.responseTime, 0);

  const totalExecutionTime = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
  const busyTime = timeline.reduce((sum, slice) => sum + (slice.isIdle ? 0 : (slice.end - slice.start)), 0);
  const cpuUtilization = totalExecutionTime > 0 ? (busyTime / totalExecutionTime) * 100 : 0;
  const throughput = totalExecutionTime > 0 ? (n / totalExecutionTime) : 0;

  let contextSwitches = 0;
  let lastProcPid = null;
  for (const slice of timeline) {
    if (!slice.isIdle) {
      if (lastProcPid !== null && lastProcPid !== slice.pid) {
        contextSwitches++;
      }
      lastProcPid = slice.pid;
    }
  }

  return {
    avgWaitingTime: Number((totalWaitingTime / n).toFixed(2)),
    avgTurnaroundTime: Number((totalTurnaroundTime / n).toFixed(2)),
    avgResponseTime: Number((totalResponseTime / n).toFixed(2)),
    totalExecutionTime,
    cpuUtilization: Number(cpuUtilization.toFixed(2)),
    throughput: Number(throughput.toFixed(4)),
    contextSwitches
  };
}

function applyContextSwitch(timeline, currentTime, prevPid, nextPid, csOverhead) {
  if (csOverhead > 0 && prevPid !== null && prevPid !== nextPid) {
    timeline.push({
      pid: 'CS',
      start: currentTime,
      end: currentTime + csOverhead,
      isIdle: true,
      isContextSwitch: true
    });
    return currentTime + csOverhead;
  }
  return currentTime;
}

/**
 * First-Come, First-Served (FCFS) Scheduling
 */
export function scheduleFCFS(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  processes.sort((a, b) => {
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid.localeCompare(b.pid);
  });

  let currentTime = 0;
  let prevPid = null;
  const timeline = [];
  const processResults = [];

  for (const proc of processes) {
    if (currentTime < proc.arrivalTime) {
      timeline.push({
        pid: 'IDLE',
        start: currentTime,
        end: proc.arrivalTime,
        isIdle: true
      });
      currentTime = proc.arrivalTime;
    }

    currentTime = applyContextSwitch(timeline, currentTime, prevPid, proc.pid, csOverhead);

    const start = currentTime;
    const end = start + proc.burstTime;
    currentTime = end;
    prevPid = proc.pid;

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
 */
export function scheduleSJF(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  let currentTime = 0;
  let prevPid = null;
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

    available.sort((a, b) => {
      if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const currentProc = available[0];
    currentTime = applyContextSwitch(timeline, currentTime, prevPid, currentProc.pid, csOverhead);

    const start = currentTime;
    const end = start + currentProc.burstTime;
    currentTime = end;
    prevPid = currentProc.pid;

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
 * Shortest Remaining Time First (SRTF) - Preemptive SJF
 */
export function scheduleSRTF(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  const n = processes.length;
  const remaining = {};
  const firstStart = {};
  const completion = {};
  processes.forEach(p => {
    remaining[p.pid] = p.burstTime;
  });

  let currentTime = 0;
  let completedCount = 0;
  let prevPid = null;
  const timeline = [];

  while (completedCount < n) {
    const available = processes.filter(p => p.arrivalTime <= currentTime && remaining[p.pid] > 0);

    if (available.length === 0) {
      const pending = processes.filter(p => remaining[p.pid] > 0);
      const nextArrival = Math.min(...pending.map(p => p.arrivalTime));
      if (timeline.length > 0 && timeline[timeline.length - 1].pid === 'IDLE' && timeline[timeline.length - 1].end === currentTime) {
        timeline[timeline.length - 1].end = nextArrival;
      } else {
        timeline.push({ pid: 'IDLE', start: currentTime, end: nextArrival, isIdle: true });
      }
      currentTime = nextArrival;
      continue;
    }

    available.sort((a, b) => {
      if (remaining[a.pid] !== remaining[b.pid]) return remaining[a.pid] - remaining[b.pid];
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const chosen = available[0];
    if (prevPid !== null && prevPid !== chosen.pid && csOverhead > 0) {
      currentTime = applyContextSwitch(timeline, currentTime, prevPid, chosen.pid, csOverhead);
    }

    if (firstStart[chosen.pid] === undefined) {
      firstStart[chosen.pid] = currentTime;
    }

    const sliceStart = currentTime;
    currentTime += 1;
    remaining[chosen.pid] -= 1;
    prevPid = chosen.pid;

    const lastSlice = timeline[timeline.length - 1];
    if (lastSlice && !lastSlice.isIdle && lastSlice.pid === chosen.pid && lastSlice.end === sliceStart) {
      lastSlice.end = currentTime;
    } else {
      timeline.push({ pid: chosen.pid, start: sliceStart, end: currentTime, isIdle: false });
    }

    if (remaining[chosen.pid] === 0) {
      completion[chosen.pid] = currentTime;
      completedCount++;
    }
  }

  const processResults = processes.map(p => {
    const ct = completion[p.pid];
    const tat = ct - p.arrivalTime;
    const wt = tat - p.burstTime;
    const rt = firstStart[p.pid] - p.arrivalTime;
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
    timeline,
    processResults,
    metrics: computeMetrics(processResults, timeline)
  };
}

/**
 * Priority Scheduling - Non-Preemptive
 */
export function schedulePriority(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  let currentTime = 0;
  let prevPid = null;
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

    available.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const currentProc = available[0];
    currentTime = applyContextSwitch(timeline, currentTime, prevPid, currentProc.pid, csOverhead);

    const start = currentTime;
    const end = start + currentProc.burstTime;
    currentTime = end;
    prevPid = currentProc.pid;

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
 * Priority Scheduling - Preemptive (with optional Aging to prevent starvation)
 */
export function schedulePriorityPreemptive(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const enableAging = Boolean(options.enableAging);
  const agingInterval = Math.max(1, Number(options.agingInterval) || 5);

  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  const n = processes.length;
  const remaining = {};
  const firstStart = {};
  const completion = {};
  const waitSinceLastRun = {};

  processes.forEach(p => {
    remaining[p.pid] = p.burstTime;
    waitSinceLastRun[p.pid] = 0;
  });

  let currentTime = 0;
  let completedCount = 0;
  let prevPid = null;
  const timeline = [];

  const getEffectivePriority = (p) => {
    if (!enableAging) return p.priority;
    const boost = Math.floor(waitSinceLastRun[p.pid] / agingInterval);
    return Math.max(0, p.priority - boost);
  };

  while (completedCount < n) {
    const available = processes.filter(p => p.arrivalTime <= currentTime && remaining[p.pid] > 0);

    if (available.length === 0) {
      const pending = processes.filter(p => remaining[p.pid] > 0);
      const nextArrival = Math.min(...pending.map(p => p.arrivalTime));
      if (timeline.length > 0 && timeline[timeline.length - 1].pid === 'IDLE' && timeline[timeline.length - 1].end === currentTime) {
        timeline[timeline.length - 1].end = nextArrival;
      } else {
        timeline.push({ pid: 'IDLE', start: currentTime, end: nextArrival, isIdle: true });
      }
      currentTime = nextArrival;
      continue;
    }

    available.sort((a, b) => {
      const effA = getEffectivePriority(a);
      const effB = getEffectivePriority(b);
      if (effA !== effB) return effA - effB;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const chosen = available[0];
    if (prevPid !== null && prevPid !== chosen.pid && csOverhead > 0) {
      currentTime = applyContextSwitch(timeline, currentTime, prevPid, chosen.pid, csOverhead);
    }

    if (firstStart[chosen.pid] === undefined) {
      firstStart[chosen.pid] = currentTime;
    }

    const sliceStart = currentTime;
    currentTime += 1;
    remaining[chosen.pid] -= 1;
    waitSinceLastRun[chosen.pid] = 0;

    // Increment wait time for other arrived ready processes
    available.forEach(p => {
      if (p.pid !== chosen.pid) {
        waitSinceLastRun[p.pid] += 1;
      }
    });

    prevPid = chosen.pid;

    const lastSlice = timeline[timeline.length - 1];
    if (lastSlice && !lastSlice.isIdle && lastSlice.pid === chosen.pid && lastSlice.end === sliceStart) {
      lastSlice.end = currentTime;
    } else {
      timeline.push({ pid: chosen.pid, start: sliceStart, end: currentTime, isIdle: false });
    }

    if (remaining[chosen.pid] === 0) {
      completion[chosen.pid] = currentTime;
      completedCount++;
    }
  }

  const processResults = processes.map(p => {
    const ct = completion[p.pid];
    const tat = ct - p.arrivalTime;
    const wt = tat - p.burstTime;
    const rt = firstStart[p.pid] - p.arrivalTime;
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
    timeline,
    processResults,
    metrics: computeMetrics(processResults, timeline)
  };
}

/**
 * Round Robin (RR) Scheduling
 * Preserves individual time-quantum slices on the Gantt chart for educational clarity.
 */
export function scheduleRoundRobin(inputProcesses, timeQuantum = 2, options = {}) {
  const quantum = Math.max(1, Number(timeQuantum) || 2);
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  processes.sort((a, b) => {
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.pid.localeCompare(b.pid);
  });

  const remainingBurst = {};
  const firstStartTime = {};
  const completionTimeMap = {};

  processes.forEach(p => {
    remainingBurst[p.pid] = p.burstTime;
  });

  let currentTime = 0;
  let prevPid = null;
  const timeline = [];
  const readyQueue = [];
  const arrivedSet = new Set();
  let completedCount = 0;
  const n = processes.length;

  const enqueueNewArrivals = (t) => {
    for (const p of processes) {
      if (!arrivedSet.has(p.pid) && p.arrivalTime <= t) {
        readyQueue.push(p.pid);
        arrivedSet.add(p.pid);
      }
    }
  };

  enqueueNewArrivals(currentTime);

  while (completedCount < n) {
    if (readyQueue.length === 0) {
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

    if (prevPid !== null && prevPid !== currentPid && csOverhead > 0) {
      currentTime = applyContextSwitch(timeline, currentTime, prevPid, currentPid, csOverhead);
      enqueueNewArrivals(currentTime);
    }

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
    prevPid = currentPid;
    remainingBurst[currentPid] -= executeTime;

    enqueueNewArrivals(currentTime);

    if (remainingBurst[currentPid] > 0) {
      readyQueue.push(currentPid);
    } else {
      completionTimeMap[currentPid] = currentTime;
      completedCount++;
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
    timeline,
    processResults,
    metrics: computeMetrics(processResults, timeline)
  };
}

/**
 * AI Adaptive Scheduler
 * Combines shortest-remaining-burst efficiency, starvation-preventing aging,
 * priority awareness, and dynamic time-quantum slicing.
 */
export function scheduleAIAdaptive(inputProcesses, options = {}) {
  const csOverhead = Math.max(0, Number(options.contextSwitchOverhead) || 0);
  const processes = cloneProcesses(inputProcesses);
  if (processes.length === 0) return { timeline: [], processResults: [], metrics: computeMetrics([], []) };

  const n = processes.length;
  const remaining = {};
  const firstStart = {};
  const completion = {};
  const waitTime = {};

  processes.forEach(p => {
    remaining[p.pid] = p.burstTime;
    waitTime[p.pid] = 0;
  });

  const avgBurst = processes.reduce((s, p) => s + p.burstTime, 0) / n;
  const maxPriority = Math.max(...processes.map(p => p.priority), 1);

  let currentTime = 0;
  let completedCount = 0;
  let prevPid = null;
  const timeline = [];

  while (completedCount < n) {
    const available = processes.filter(p => p.arrivalTime <= currentTime && remaining[p.pid] > 0);

    if (available.length === 0) {
      const pending = processes.filter(p => remaining[p.pid] > 0);
      const nextArrival = Math.min(...pending.map(p => p.arrivalTime));
      timeline.push({ pid: 'IDLE', start: currentTime, end: nextArrival, isIdle: true });
      currentTime = nextArrival;
      continue;
    }

    // Score each ready process (lower score = higher dispatch urgency)
    available.sort((a, b) => {
      const scoreA =
        (remaining[a.pid] / (avgBurst || 1)) * 0.55 +
        (a.priority / (maxPriority || 1)) * 0.25 -
        (waitTime[a.pid] / (avgBurst * 2 || 1)) * 0.35;
      const scoreB =
        (remaining[b.pid] / (avgBurst || 1)) * 0.55 +
        (b.priority / (maxPriority || 1)) * 0.25 -
        (waitTime[b.pid] / (avgBurst * 2 || 1)) * 0.35;

      if (Math.abs(scoreA - scoreB) > 1e-6) return scoreA - scoreB;
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.pid.localeCompare(b.pid);
    });

    const chosen = available[0];

    // Dynamic quantum = 80th percentile of currently ready remaining bursts (clamped 1..6)
    const readyBursts = available.map(p => remaining[p.pid]).sort((a, b) => a - b);
    const qDynamic = Math.max(1, Math.min(6, Math.round(readyBursts[Math.floor(readyBursts.length * 0.8)] || 2)));

    if (prevPid !== null && prevPid !== chosen.pid && csOverhead > 0) {
      currentTime = applyContextSwitch(timeline, currentTime, prevPid, chosen.pid, csOverhead);
    }

    if (firstStart[chosen.pid] === undefined) {
      firstStart[chosen.pid] = currentTime;
    }

    const execTime = Math.min(qDynamic, remaining[chosen.pid]);
    const start = currentTime;
    const end = start + execTime;

    timeline.push({ pid: chosen.pid, start, end, isIdle: false });

    currentTime = end;
    remaining[chosen.pid] -= execTime;
    waitTime[chosen.pid] = 0;
    available.forEach(p => {
      if (p.pid !== chosen.pid) waitTime[p.pid] += execTime;
    });
    prevPid = chosen.pid;

    if (remaining[chosen.pid] === 0) {
      completion[chosen.pid] = currentTime;
      completedCount++;
    }
  }

  const processResults = processes.map(p => {
    const ct = completion[p.pid];
    const tat = ct - p.arrivalTime;
    const wt = tat - p.burstTime;
    const rt = firstStart[p.pid] - p.arrivalTime;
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
    timeline,
    processResults,
    metrics: computeMetrics(processResults, timeline)
  };
}

/**
 * Universal runner to execute an algorithm by name.
 */
export function runAlgorithm(algorithmName, processes, timeQuantum = 2, options = {}) {
  switch (String(algorithmName || 'FCFS').toUpperCase()) {
    case 'FCFS':
      return scheduleFCFS(processes, options);
    case 'SJF':
      return scheduleSJF(processes, options);
    case 'SRTF':
      return scheduleSRTF(processes, options);
    case 'PRIORITY':
      return schedulePriority(processes, options);
    case 'PRIORITY_PREEMPTIVE':
      return schedulePriorityPreemptive(processes, options);
    case 'RR':
    case 'ROUND_ROBIN':
      return scheduleRoundRobin(processes, timeQuantum, options);
    case 'AI_ADAPTIVE':
      return scheduleAIAdaptive(processes, options);
    default:
      return scheduleFCFS(processes, options);
  }
}
