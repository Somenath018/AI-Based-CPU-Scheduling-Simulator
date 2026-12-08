/**
 * AI-Based CPU Scheduling Simulator - ML & Explainable Recommendation Engine
 *
 * Combines:
 * 1. A lightweight Multinomial Softmax ML Classifier trained on normalized OS workload features
 *    (burst CV, convoy ratio, arrival spread, priority entropy, process count, quantum ratio).
 * 2. Exponential Averaging CPU Burst Predictor (tau_{n+1} = alpha * t_n + (1 - alpha) * tau_n).
 * 3. Explainable hybrid decision analysis backed by live multi-algorithm benchmarking.
 */

import {
  scheduleFCFS,
  scheduleSJF,
  scheduleSRTF,
  schedulePriority,
  schedulePriorityPreemptive,
  scheduleRoundRobin,
  scheduleAIAdaptive
} from './algorithms.js';

/**
 * Pre-trained Multinomial Logistic Regression weights for workload classification.
 * Feature vector x = [1 (bias), nNorm, burstCV, convoyScore, arrivalSpreadNorm, prioritySpreadNorm, interactiveScore]
 */
const ML_WEIGHTS = {
  FCFS:                [ 0.80, -0.60, -1.80, -2.50, -0.40, -0.50, -0.60],
  SJF:                 [ 0.40,  0.20,  1.60,  2.10, -0.70, -0.20, -0.40],
  SRTF:                [ 0.10,  0.50,  1.80,  2.20,  1.60, -0.20,  0.20],
  PRIORITY:            [-0.20,  0.10,  0.20,  0.10, -0.30,  2.20, -0.30],
  PRIORITY_PREEMPTIVE: [-0.30,  0.30,  0.30,  0.20,  1.30,  2.40,  0.10],
  RR:                  [ 0.20,  1.20, -0.30, -0.40,  0.40, -0.30,  2.10],
  AI_ADAPTIVE:         [ 0.30,  0.80,  1.10,  1.20,  0.90,  1.10,  1.20]
};

function softmax(logits) {
  const maxLogit = Math.max(...Object.values(logits));
  const exps = {};
  let sum = 0;
  for (const [k, v] of Object.entries(logits)) {
    const e = Math.exp(v - maxLogit);
    exps[k] = e;
    sum += e;
  }
  const probs = {};
  for (const [k, e] of Object.entries(exps)) {
    probs[k] = Number(((e / (sum || 1)) * 100).toFixed(1));
  }
  return probs;
}

/**
 * Computes workload statistics from input processes.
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

  const burstVariance = bursts.reduce((acc, v) => acc + Math.pow(v - avgBurst, 2), 0) / n;
  const burstStdDev = Math.sqrt(burstVariance);
  const burstCV = avgBurst > 0 ? (burstStdDev / avgBurst) : 0;

  const allArriveAtZero = arrivals.every(a => a === 0);
  const minArrival = Math.min(...arrivals);
  const maxArrival = Math.max(...arrivals);
  const arrivalSpan = maxArrival - minArrival;

  const distinctPriorities = new Set(priorities).size;
  const prioritySpread = Math.max(...priorities) - Math.min(...priorities);

  const sortedByArrival = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
  const firstBurst = sortedByArrival[0]?.burstTime || 0;
  const remainingAvgBurst = n > 1
    ? sortedByArrival.slice(1).reduce((sum, p) => sum + p.burstTime, 0) / (n - 1)
    : firstBurst;
  const convoyRatio = remainingAvgBurst > 0 ? (firstBurst / remainingAvgBurst) : 1;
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
    convoyRatio: Number(convoyRatio.toFixed(2)),
    hasConvoyRisk,
    sortedByArrival
  };
}

/**
 * Predicts next CPU burst using Exponential Averaging:
 * tau_{n+1} = alpha * t_n + (1 - alpha) * tau_n
 */
export function predictNextBurst(processes, alpha = 0.5, initialTau = 5) {
  if (!processes || processes.length === 0) return { predictedBurst: 0, history: [] };
  let tau = Number(initialTau) || 5;
  const history = [];
  for (const p of processes) {
    const actual = Number(p.burstTime);
    const nextTau = alpha * actual + (1 - alpha) * tau;
    history.push({
      pid: p.pid,
      actual,
      priorEstimate: Number(tau.toFixed(2)),
      nextEstimate: Number(nextTau.toFixed(2))
    });
    tau = nextTau;
  }
  return {
    predictedBurst: Number(tau.toFixed(2)),
    alpha,
    history
  };
}

/**
 * Runs the Multinomial Softmax ML Classifier on workload features.
 */
export function classifyWorkloadML(workload, userQuantum = 2) {
  const nNorm = Math.min(workload.count / 10, 1.5);
  const burstCV = Math.min(workload.burstCV, 2.0);
  const convoyScore = workload.hasConvoyRisk ? Math.min(workload.convoyRatio / 4, 1.5) : 0;
  const arrivalSpreadNorm = workload.avgBurst > 0 ? Math.min(workload.arrivalSpan / (workload.avgBurst * 2), 1.5) : 0;
  const prioritySpreadNorm = workload.distinctPriorities > 1 ? Math.min(workload.prioritySpread / 4, 1.5) : 0;
  const interactiveScore = (workload.count >= 4 && userQuantum <= workload.avgBurst) ? 1.0 : 0.2;

  const features = [1, nNorm, burstCV, convoyScore, arrivalSpreadNorm, prioritySpreadNorm, interactiveScore];
  const logits = {};

  for (const [algo, weights] of Object.entries(ML_WEIGHTS)) {
    logits[algo] = weights.reduce((sum, w, idx) => sum + w * features[idx], 0);
  }

  const probabilities = softmax(logits);
  const sorted = Object.entries(probabilities).sort((a, b) => b[1] - a[1]);

  return {
    topPrediction: sorted[0][0],
    topProbability: sorted[0][1],
    probabilities,
    ranked: sorted.map(([algorithm, probability]) => ({ algorithm, probability }))
  };
}

/**
 * Runs all algorithms to gather comparative metrics for the workload.
 */
export function benchmarkAllAlgorithms(processes, timeQuantum = 2, options = {}) {
  if (!processes || processes.length === 0) return {};

  return {
    FCFS: scheduleFCFS(processes, options),
    SJF: scheduleSJF(processes, options),
    SRTF: scheduleSRTF(processes, options),
    PRIORITY: schedulePriority(processes, options),
    PRIORITY_PREEMPTIVE: schedulePriorityPreemptive(processes, options),
    RR: scheduleRoundRobin(processes, timeQuantum, options),
    AI_ADAPTIVE: scheduleAIAdaptive(processes, options)
  };
}

/**
 * Suggests an optimal Time Quantum for Round Robin (80% burst rule).
 */
export function calculateOptimalQuantum(processes) {
  if (!processes || processes.length === 0) return 2;
  const bursts = processes.map(p => Number(p.burstTime)).sort((a, b) => a - b);
  const index80 = Math.floor(bursts.length * 0.8);
  const qCandidate = bursts[index80] || bursts[bursts.length - 1];
  return Math.max(1, Math.round(qCandidate));
}

/**
 * Core ML + Explainable recommendation engine.
 */
export function generateRecommendation(processes, userQuantum = 2, options = {}) {
  if (!processes || processes.length === 0) {
    return {
      recommendedAlgorithm: '—',
      confidence: 0,
      title: 'Awaiting Process Data',
      summary: 'No processes added yet. Enter your question\'s processes into the table above to receive an intelligent ML scheduling recommendation and benchmark analysis.',
      keyFactors: ['No active processes in workload table.'],
      advantages: [],
      limitations: [],
      suggestedQuantum: 2,
      mlPrediction: null,
      burstPrediction: null,
      benchmark: {}
    };
  }

  const workload = analyzeWorkload(processes);
  const optimalQuantum = calculateOptimalQuantum(processes);
  const mlPrediction = classifyWorkloadML(workload, userQuantum);
  const burstPrediction = predictNextBurst(processes, 0.5, workload.avgBurst);
  const benchmark = benchmarkAllAlgorithms(processes, userQuantum, options);

  const fcfsAwt = benchmark.FCFS.metrics.avgWaitingTime;
  const sjfAwt = benchmark.SJF.metrics.avgWaitingTime;
  const srtfAwt = benchmark.SRTF.metrics.avgWaitingTime;
  const prioAwt = benchmark.PRIORITY.metrics.avgWaitingTime;
  const prioPreAwt = benchmark.PRIORITY_PREEMPTIVE.metrics.avgWaitingTime;
  const rrAwt = benchmark.RR.metrics.avgWaitingTime;
  const aiAwt = benchmark.AI_ADAPTIVE.metrics.avgWaitingTime;

  const keyFactors = [];
  keyFactors.push(`Workload contains ${workload.count} processes (Avg BT = ${workload.avgBurst} ms, Predicted Next BT = ${burstPrediction.predictedBurst} ms via Exponential Averaging).`);

  if (workload.burstCV > 0.6) {
    keyFactors.push(`High burst time variability detected (CV = ${workload.burstCV}, Max/Min = ${workload.burstRatio}x).`);
  } else {
    keyFactors.push(`Uniform burst times detected (CV = ${workload.burstCV}), reducing scheduling disparity.`);
  }

  const firstProcPid = workload.sortedByArrival[0]?.pid || 'First process';
  if (workload.hasConvoyRisk) {
    keyFactors.push(`Convoy Effect detected: Long initial process ${firstProcPid} (BT=${workload.sortedByArrival[0].burstTime} ms) blocks shorter tasks in FCFS.`);
  }

  const hasMeaningfulPriorities = workload.distinctPriorities > 1 && workload.prioritySpread >= 2;
  if (hasMeaningfulPriorities) {
    keyFactors.push(`Distinct priority levels detected (${workload.distinctPriorities} tiers, spread = ${workload.prioritySpread}).`);
  }

  keyFactors.push(`ML Softmax Classifier top pick: ${mlPrediction.topPrediction} (${mlPrediction.topProbability}% probability).`);

  let recommended = 'SRTF';
  let confidence = 85;
  let title = '';
  let summary = '';
  let advantages = [];
  let limitations = [];

  if (workload.hasConvoyRisk) {
    if (!workload.allArriveAtZero && srtfAwt < sjfAwt) {
      recommended = 'SRTF';
      confidence = Math.min(98, Math.round(88 + workload.burstCV * 8));
      title = 'Shortest Remaining Time First (SRTF) Recommended';
      summary = `A Convoy Effect was detected: ${firstProcPid} monopolizes the CPU early under FCFS (AWT: ${fcfsAwt} ms). Because processes arrive at staggered times, preemptive SRTF achieves the lowest Average Waiting Time (${srtfAwt} ms vs SJF: ${sjfAwt} ms).`;
      advantages = [
        'Provably optimal AWT for preemptive workloads with staggered arrivals.',
        `Reduces average waiting time by ${(Math.max(0, fcfsAwt - srtfAwt)).toFixed(2)} ms compared to FCFS.`,
        'Immediately preempts long jobs when shorter tasks arrive.'
      ];
      limitations = [
        'Requires CPU burst estimation (e.g., Exponential Averaging).',
        'Incurs context-switching overhead and potential starvation for long jobs.'
      ];
    } else {
      recommended = 'SJF';
      confidence = Math.min(98, Math.round(88 + workload.burstCV * 8));
      title = 'Shortest Job First (SJF) Recommended';
      summary = `A Convoy Effect was detected: ${firstProcPid} monopolizes the CPU early under FCFS (AWT: ${fcfsAwt} ms). SJF minimizes queue congestion and lowers Average Waiting Time to ${sjfAwt} ms.`;
      advantages = [
        'Provably optimal non-preemptive average waiting time.',
        'Eliminates the Convoy Effect without preemption overhead.',
        `Reduces average waiting time by ${(Math.max(0, fcfsAwt - sjfAwt)).toFixed(2)} ms compared to FCFS.`
      ];
      limitations = [
        'Requires prior knowledge or estimation of process burst times.',
        'Long-burst jobs may suffer starvation under continuous short arrivals.'
      ];
    }
  } else if (hasMeaningfulPriorities && Math.min(prioAwt, prioPreAwt) <= sjfAwt * 1.25) {
    if (!workload.allArriveAtZero && prioPreAwt <= prioAwt) {
      recommended = 'PRIORITY_PREEMPTIVE';
      confidence = 89;
      title = 'Preemptive Priority Scheduling Recommended';
      summary = `Distinct priority tiers (${workload.distinctPriorities} levels) with staggered arrivals make Preemptive Priority ideal (AWT: ${prioPreAwt} ms). Urgent tasks preempt lower-priority work immediately.`;
      advantages = [
        'Enforces strict urgency and immediate preemption for high-priority arrivals.',
        'Supports Aging to prevent indefinite starvation of low-priority processes.'
      ];
      limitations = [
        'Can cause starvation without Aging enabled.',
        'Adds context-switching overhead when high-priority jobs arrive.'
      ];
    } else {
      recommended = 'PRIORITY';
      confidence = 88;
      title = 'Non-Preemptive Priority Scheduling Recommended';
      summary = `The process set defines ${workload.distinctPriorities} distinct priority tiers. Non-Preemptive Priority ensures urgent processes execute ahead of background tasks with zero preemption overhead.`;
      advantages = [
        'Strictly enforces external urgency and system privileges.',
        `Delivers ${benchmark.PRIORITY.metrics.avgTurnaroundTime} ms average turnaround time.`
      ];
      limitations = [
        'Risk of starvation for low-priority tasks without aging.',
        'Cannot preempt a running low-priority job if an urgent job arrives.'
      ];
    }
  } else if (srtfAwt < fcfsAwt && srtfAwt < sjfAwt && srtfAwt <= rrAwt) {
    recommended = 'SRTF';
    confidence = Math.min(96, Math.round(86 + workload.burstCV * 8));
    title = 'Shortest Remaining Time First (SRTF) Recommended';
    summary = `SRTF achieves the lowest Average Waiting Time (${srtfAwt} ms vs SJF: ${sjfAwt} ms, FCFS: ${fcfsAwt} ms, RR: ${rrAwt} ms) by preempting longer jobs whenever a shorter burst arrives.`;
    advantages = [
      'Minimizes Average Waiting Time across dynamic arrival schedules.',
      `Outperforms FCFS by ${(Math.max(0, fcfsAwt - srtfAwt)).toFixed(2)} ms.`
    ];
    limitations = [
      'Higher context switch count than non-preemptive SJF.',
      'Requires burst time estimation.'
    ];
  } else if (sjfAwt < fcfsAwt && sjfAwt <= rrAwt) {
    recommended = 'SJF';
    confidence = Math.min(96, Math.round(85 + workload.burstCV * 10));
    title = 'Shortest Job First (SJF) Recommended';
    summary = `SJF achieves the lowest Average Waiting Time (${sjfAwt} ms vs FCFS: ${fcfsAwt} ms, RR: ${rrAwt} ms) with minimal context switching.`;
    advantages = [
      'Provably optimal non-preemptive average waiting time.',
      `Outperforms FCFS waiting time by ${(Math.max(0, fcfsAwt - sjfAwt)).toFixed(2)} ms.`
    ];
    limitations = [
      'Requires advance knowledge of CPU burst time.',
      'Longer jobs face potential starvation during bursts of short jobs.'
    ];
  } else if (workload.count >= 4 && userQuantum <= workload.avgBurst) {
    if (aiAwt <= rrAwt) {
      recommended = 'AI_ADAPTIVE';
      confidence = 91;
      title = 'AI Adaptive Scheduler Recommended';
      summary = `For this interactive multi-process workload, AI Adaptive balances short-burst priority, aging, and a dynamic time quantum to achieve ${aiAwt} ms AWT (vs RR: ${rrAwt} ms) with zero starvation.`;
      advantages = [
        'Prevents starvation via dynamic waiting-time aging.',
        'Adapts time quantum dynamically to the 80th percentile of ready bursts.'
      ];
      limitations = [
        'Slightly higher scheduling computation per dispatch than static RR.'
      ];
    } else {
      recommended = 'RR';
      confidence = 90;
      title = 'Round Robin (RR) Recommended';
      summary = `Round Robin is optimal for interactive time-sharing. With Quantum = ${userQuantum} ms, it guarantees fair CPU slicing and fast response (Avg RT: ${benchmark.RR.metrics.avgResponseTime} ms).`;
      advantages = [
        'Guarantees fair CPU time-slicing without starvation.',
        `Low Avg Response Time (${benchmark.RR.metrics.avgResponseTime} ms).`
      ];
      limitations = [
        'Higher context switching overhead than non-preemptive policies.',
        `Suggested optimal quantum: ${optimalQuantum} ms.`
      ];
    }
  } else {
    recommended = 'FCFS';
    confidence = 82;
    title = 'First-Come, First-Served (FCFS) Recommended';
    summary = `The workload has uniform bursts with low variance (CV = ${workload.burstCV}). FCFS delivers straightforward FIFO execution with zero preemption overhead and zero starvation risk.`;
    advantages = [
      'Simplest implementation with zero scheduling overhead.',
      'Completely starvation-free FIFO ordering.'
    ];
    limitations = [
      'Prone to Convoy Effect if a long burst arrives early.'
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
    mlPrediction,
    burstPrediction,
    benchmark
  };
}
