/**
 * AI-Based CPU Scheduling Simulator - Intelligent Recommendation Engine
 * 
 * Architecture Note:
 * This module implements an explainable, rule-based heuristic recommendation
 * engine that evaluates workload characteristics (burst time variance, arrival patterns,
 * priority distributions, and comparative benchmark results).
 * 
 * The interface is modular and decoupled so that a future trained Machine Learning
 * model (e.g., TensorFlow.js / ONNX model) can be plugged in seamlessly.
 */

import { scheduleFCFS, scheduleSJF, schedulePriority, scheduleRoundRobin } from './algorithms.js';

/**
 * Computes workload statistics from input processes.
 * @param {Array} processes 
 * @returns {Object}
 */
export function analyzeWorkload(processes) {
  if (!processes || processes.length === 0) {
    return null;
  }

  const n = processes.length;
  const bursts = processes.map(p => Number(p.burstTime));
  const arrivals = processes.map(p => Number(p.arrivalTime));
  const priorities = processes.map(p => Number(p.priority));

  const totalBurst = bursts.reduce((acc, v) => acc + v, 0);
  const avgBurst = totalBurst / n;
  const minBurst = Math.min(...bursts);
  const maxBurst = Math.max(...bursts);

  // Standard deviation & coefficient of variation of burst times
  const burstVariance = bursts.reduce((acc, v) => acc + Math.pow(v - avgBurst, 2), 0) / n;
  const burstStdDev = Math.sqrt(burstVariance);
  const burstCV = avgBurst > 0 ? (burstStdDev / avgBurst) : 0;

  // Arrival pattern
  const allArriveAtZero = arrivals.every(a => a === 0);
  const minArrival = Math.min(...arrivals);
  const maxArrival = Math.max(...arrivals);
  const arrivalSpan = maxArrival - minArrival;

  // Priority distribution
  const distinctPriorities = new Set(priorities).size;
  const prioritySpread = Math.max(...priorities) - Math.min(...priorities);

  // Convoy effect detector for FCFS
  // (e.g., First arriving process has a very large burst compared to later arriving short jobs)
  const sortedByArrival = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
  const firstBurst = sortedByArrival[0]?.burstTime || 0;
  const remainingAvgBurst = n > 1 
    ? sortedByArrival.slice(1).reduce((sum, p) => sum + p.burstTime, 0) / (n - 1)
    : firstBurst;
  const hasConvoyRisk = firstBurst > (remainingAvgBurst * 2.2) && n >= 3;

  return {
    count: n,
    avgBurst: Number(avgBurst.toFixed(2)),
    minBurst,
    maxBurst,
    burstRatio: Number((maxBurst / (minBurst || 1)).toFixed(2)),
    burstStdDev: Number(burstStdDev.toFixed(2)),
    burstCV: Number(burstCV.toFixed(2)),
    allArriveAtZero,
    arrivalSpan,
    distinctPriorities,
    prioritySpread,
    hasConvoyRisk,
    sortedByArrival
  };
}

/**
 * Runs all algorithms to gather actual comparative metrics for the workload.
 * @param {Array} processes 
 * @param {number} timeQuantum 
 * @returns {Object}
 */
export function benchmarkAllAlgorithms(processes, timeQuantum = 2) {
  if (!processes || processes.length === 0) return {};

  const fcfs = scheduleFCFS(processes);
  const sjf = scheduleSJF(processes);
  const priority = schedulePriority(processes);
  const rr = scheduleRoundRobin(processes, timeQuantum);

  return {
    FCFS: fcfs,
    SJF: sjf,
    PRIORITY: priority,
    RR: rr
  };
}

/**
 * Suggests an optimal Time Quantum for Round Robin based on burst time distribution.
 * Rule: Standard OS rule of thumb - 80% of CPU bursts should be shorter than time quantum.
 * @param {Array} processes 
 * @returns {number}
 */
export function calculateOptimalQuantum(processes) {
  if (!processes || processes.length === 0) return 2;
  const bursts = processes.map(p => Number(p.burstTime)).sort((a, b) => a - b);
  const index80 = Math.floor(bursts.length * 0.8);
  const qCandidate = bursts[index80] || bursts[bursts.length - 1];
  return Math.max(1, Math.round(qCandidate));
}

/**
 * Core explainable recommendation engine.
 * @param {Array} processes 
 * @param {number} userQuantum 
 * @returns {Object}
 */
export function generateRecommendation(processes, userQuantum = 2) {
  if (!processes || processes.length === 0) {
    return {
      recommendedAlgorithm: '—',
      confidence: 0,
      title: 'Awaiting Process Data',
      summary: 'No processes added yet. Enter your question\'s processes into the table above to receive an intelligent scheduling recommendation and benchmark analysis.',
      keyFactors: ['No active processes in workload table.'],
      advantages: [],
      limitations: [],
      benchmark: {}
    };
  }

  const workload = analyzeWorkload(processes);
  const optimalQuantum = calculateOptimalQuantum(processes);
  const benchmark = benchmarkAllAlgorithms(processes, userQuantum);

  const fcfsAwt = benchmark.FCFS.metrics.avgWaitingTime;
  const sjfAwt = benchmark.SJF.metrics.avgWaitingTime;
  const prioAwt = benchmark.PRIORITY.metrics.avgWaitingTime;
  const rrAwt = benchmark.RR.metrics.avgWaitingTime;

  const keyFactors = [];
  let recommended = 'SJF';
  let confidence = 85;
  let title = '';
  let summary = '';
  let advantages = [];
  let limitations = [];

  // Factor 1: Process Count
  keyFactors.push(`Workload contains ${workload.count} processes with an average burst time of ${workload.avgBurst} ms.`);

  // Factor 2: Burst Variance
  if (workload.burstCV > 0.6) {
    keyFactors.push(`High burst time variability detected (CV = ${workload.burstCV}, Max/Min = ${workload.burstRatio}x).`);
  } else {
    keyFactors.push(`Uniform burst times detected (CV = ${workload.burstCV}), reducing scheduling disparity.`);
  }

  // Factor 3: Convoy Risk
  if (workload.hasConvoyRisk) {
    keyFactors.push(`Convoy Effect detected: Long initial process (BT=${workload.sortedByArrival[0].burstTime}) blocks subsequent shorter tasks in FCFS.`);
  }

  // Factor 4: Priority Diversity
  const hasMeaningfulPriorities = workload.distinctPriorities > 1 && workload.prioritySpread >= 2;
  if (hasMeaningfulPriorities) {
    keyFactors.push(`Distinct priority levels detected across processes (${workload.distinctPriorities} priority levels).`);
  }

  // Decision Tree Logic
  if (workload.hasConvoyRisk) {
    // Convoy Effect takes precedence: long job arriving first blocks short jobs in FCFS
    recommended = 'SJF';
    confidence = Math.min(98, Math.round(88 + (workload.burstCV * 8)));
    title = 'Shortest Job First (SJF) Recommended';
    summary = `A severe Convoy Effect was detected: A long-burst process (P1) monopolizes the CPU early, causing short subsequent processes to suffer extended waiting times under FCFS. SJF minimizes queue congestion and dramatically lowers Average Waiting Time to ${sjfAwt} ms (vs FCFS: ${fcfsAwt} ms).`;
    advantages = [
      'Provably optimal: Minimizes average waiting time across the entire process set.',
      'Eliminates the Convoy Effect by scheduling shorter, high-throughput tasks first.',
      `Reduces average waiting time by ${(Math.max(0, fcfsAwt - sjfAwt)).toFixed(2)} ms compared to FCFS.`
    ];
    limitations = [
      'Requires prior knowledge or estimation of process burst times (e.g. exponential averaging in OS).',
      'Long-burst jobs may suffer starvation if short processes arrive continuously.'
    ];
  } else if (hasMeaningfulPriorities && prioAwt <= sjfAwt * 1.25) {
    // User configured distinct non-trivial priorities and priority performance is strong
    recommended = 'PRIORITY';
    confidence = 88;
    title = 'Non-Preemptive Priority Scheduling Recommended';
    summary = `The process set defines critical priority levels with substantial variance (${workload.distinctPriorities} distinct priority tiers). Priority Scheduling guarantees that mission-critical and urgent processes obtain CPU dispatch ahead of lower-priority background tasks.`;
    advantages = [
      'Strictly enforces external urgency, deadlines, and system privileges.',
      'Prevents critical processes from waiting behind lower-priority tasks.',
      `Delivers an average turnaround time of ${benchmark.PRIORITY.metrics.avgTurnaroundTime} ms for prioritized tasks.`
    ];
    limitations = [
      'Risk of indefinite blocking (starvation) for low-priority processes under sustained high-priority traffic.',
      'Real operating systems mitigate this through aging (gradually incrementing priority of waiting jobs).'
    ];
  } else if (sjfAwt < fcfsAwt && sjfAwt <= rrAwt) {
    // SJF gives minimum average waiting time
    recommended = 'SJF';
    confidence = Math.min(96, Math.round(85 + (workload.burstCV * 10)));
    title = 'Shortest Job First (SJF) Recommended';
    summary = `SJF achieves the lowest Average Waiting Time (${sjfAwt} ms compared to FCFS: ${fcfsAwt} ms, RR: ${rrAwt} ms). By ordering tasks by burst duration, short processes leave the system promptly, minimizing overall queue latency.`;
    advantages = [
      'Provably optimal: Minimizes average waiting time across all processes.',
      'High throughput for systems dominated by short computational bursts.',
      `Outperforms FCFS waiting time by ${(Math.max(0, fcfsAwt - sjfAwt)).toFixed(2)} ms.`
    ];
    limitations = [
      'Requires advance knowledge of CPU burst time.',
      'Longer jobs face potential starvation during bursts of incoming short jobs.'
    ];
  } else if (workload.count >= 4 && userQuantum <= workload.avgBurst) {
    // Round Robin
    recommended = 'RR';
    confidence = 90;
    title = 'Round Robin (RR) Recommended';
    summary = `Round Robin is optimal for interactive and time-sharing environments. With Time Quantum = ${userQuantum} ms, it guarantees fair CPU allocation and fast initial response times (Average RT: ${benchmark.RR.metrics.avgResponseTime} ms).`;
    advantages = [
      'Guarantees fair CPU time-slicing without starvation.',
      `Excellent responsiveness (Avg Response Time: ${benchmark.RR.metrics.avgResponseTime} ms).`,
      'Ideal for multi-user interactive systems where starvation cannot be tolerated.'
    ];
    limitations = [
      'Higher context switching overhead compared to non-preemptive algorithms.',
      `Performance heavily relies on time quantum selection (Suggested optimal quantum: ${optimalQuantum} ms).`
    ];
  } else {
    // FCFS default when simple or uniform
    recommended = 'FCFS';
    confidence = 82;
    title = 'First-Come, First-Served (FCFS) Recommended';
    summary = `The process set exhibits predictable, uniform bursts with minimal variance. FCFS delivers straightforward FIFO execution with zero context switching penalty and zero starvation risk.`;
    advantages = [
      'Simplest implementation with zero scheduling overhead.',
      'Inherently fair in order of arrival; completely starvation-free.',
      `Low scheduling complexity with ${benchmark.FCFS.metrics.avgTurnaroundTime} ms turnaround time.`
    ];
    limitations = [
      'Prone to severe Convoy Effect if a large burst process arrives early.',
      'Average waiting time is generally suboptimal compared to SJF.'
    ];
  }

  return {
    recommendedAlgorithm: recommended,
    confidence,
    title,
    summary,
    keyFactors,
    advantages,
    limitations,
    suggestedQuantum: optimalQuantum,
    benchmark
  };
}
