/**
 * CPU Scheduling Simulator - Main Application Controller
 */

import { runAlgorithm } from './algorithms.js';
import { renderGanttChart, getProcessColor } from './gantt.js';
import { SimulationEngine } from './simulation.js';
import { renderComparisonChart } from './charts.js';
import { generateRecommendation } from './aiRecommender.js';

// Default / Preset Datasets
const PRESETS = {
  standard: [
    { pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 3 },
    { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
    { pid: 'P3', arrivalTime: 2, burstTime: 2, priority: 2 },
    { pid: 'P4', arrivalTime: 3, burstTime: 4, priority: 4 }
  ],
  convoy: [
    { pid: 'P1', arrivalTime: 0, burstTime: 18, priority: 3 },
    { pid: 'P2', arrivalTime: 1, burstTime: 2, priority: 2 },
    { pid: 'P3', arrivalTime: 2, burstTime: 3, priority: 1 },
    { pid: 'P4', arrivalTime: 3, burstTime: 1, priority: 4 }
  ],
  priority: [
    { pid: 'P1', arrivalTime: 0, burstTime: 4, priority: 4 },
    { pid: 'P2', arrivalTime: 1, burstTime: 5, priority: 1 },
    { pid: 'P3', arrivalTime: 2, burstTime: 2, priority: 3 },
    { pid: 'P4', arrivalTime: 3, burstTime: 6, priority: 2 },
    { pid: 'P5', arrivalTime: 4, burstTime: 3, priority: 5 }
  ],
  timesharing: [
    { pid: 'P1', arrivalTime: 0, burstTime: 8, priority: 1 },
    { pid: 'P2', arrivalTime: 1, burstTime: 6, priority: 2 },
    { pid: 'P3', arrivalTime: 2, burstTime: 4, priority: 1 },
    { pid: 'P4', arrivalTime: 3, burstTime: 7, priority: 3 }
  ]
};

class AppController {
  constructor() {
    this.processes = [];
    this.selectedAlgorithm = 'FCFS';
    this.timeQuantum = 2;
    this.simulationSpeed = 1.0;
    this.editingPid = null;

    this.currentScheduleResult = null;
    this.simulationEngine = null;

    this.dom = {};
  }

  init() {
    this.cacheDom();
    this.initSimulationEngine();
    this.bindEvents();
    this.loadState();
    this.refreshAll();
  }

  cacheDom() {
    this.dom = {
      // Process inputs
      processTableBody: document.getElementById('processTableBody'),
      inputPid: document.getElementById('inputPid'),
      inputArrival: document.getElementById('inputArrival'),
      inputBurst: document.getElementById('inputBurst'),
      inputPriority: document.getElementById('inputPriority'),
      btnAddProcess: document.getElementById('btnAddProcess'),
      btnClearAll: document.getElementById('btnClearAll'),
      btnLoadSample: document.getElementById('btnLoadSample'),
      presetSelect: document.getElementById('presetSelect'),

      // Algorithm controls
      algoPills: document.querySelectorAll('.algo-pill'),
      quantumContainer: document.getElementById('quantumContainer'),
      inputQuantum: document.getElementById('inputQuantum'),

      // Simulation controls
      btnStartSim: document.getElementById('btnStartSim'),
      btnPauseSim: document.getElementById('btnPauseSim'),
      btnResumeSim: document.getElementById('btnResumeSim'),
      btnResetSim: document.getElementById('btnResetSim'),
      selectSpeed: document.getElementById('selectSpeed'),

      // Live monitor
      cpuCoreCard: document.getElementById('cpuCoreCard'),
      cpuProcName: document.getElementById('cpuProcName'),
      cpuSubtext: document.getElementById('cpuSubtext'),
      simClockVal: document.getElementById('simClockVal'),
      readyQueueChips: document.getElementById('readyQueueChips'),
      completedChips: document.getElementById('completedChips'),

      // Gantt chart
      ganttContainer: document.getElementById('ganttContainer'),

      // Metrics overview cards
      statTotalTime: document.getElementById('statTotalTime'),
      statAvgWT: document.getElementById('statAvgWT'),
      statAvgTAT: document.getElementById('statAvgTAT'),
      statAvgRT: document.getElementById('statAvgRT'),
      statCpuUtil: document.getElementById('statCpuUtil'),
      statThroughput: document.getElementById('statThroughput'),

      // Performance table
      metricsTableBody: document.getElementById('metricsTableBody'),

      // Comparison section
      comparisonTableBody: document.getElementById('comparisonTableBody'),
      comparisonChartCanvas: document.getElementById('comparisonChartCanvas'),

      // AI recommendation
      aiVerdictBox: document.getElementById('aiVerdictBox'),
      aiAlgoName: document.getElementById('aiAlgoName'),
      aiConfidenceTrack: document.getElementById('aiConfidenceTrack'),
      aiConfidenceText: document.getElementById('aiConfidenceText'),
      aiSummaryText: document.getElementById('aiSummaryText'),
      aiFactorsList: document.getElementById('aiFactorsList'),
      aiProsList: document.getElementById('aiProsList'),
      aiConsList: document.getElementById('aiConsList'),
      btnApplyAiRecommendation: document.getElementById('btnApplyAiRecommendation'),

      // Toast container
      toastContainer: document.getElementById('toastContainer')
    };
  }

  initSimulationEngine() {
    this.simulationEngine = new SimulationEngine({
      onTick: (state) => this.handleSimulationTick(state),
      onStateChange: (state) => this.handleSimulationStateChange(state),
      onFinish: () => {
        this.showToast('Simulation completed successfully!', 'success');
      }
    });
  }

  bindEvents() {
    // Process form
    this.dom.btnAddProcess.addEventListener('click', () => this.handleSaveProcess());
    this.dom.btnClearAll.addEventListener('click', () => this.handleClearAll());
    this.dom.btnLoadSample.addEventListener('click', () => this.handleLoadPreset());

    if (this.dom.presetSelect) {
      this.dom.presetSelect.addEventListener('change', () => this.handleLoadPreset());
    }

    // Algorithm selection
    this.dom.algoPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        const algo = pill.dataset.algo;
        if (algo) {
          this.setAlgorithm(algo);
        }
      });
    });

    // Time quantum input
    this.dom.inputQuantum.addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      if (isNaN(val) || val <= 0) {
        this.showToast('Time Quantum must be a positive integer (> 0).', 'error');
        this.dom.inputQuantum.value = this.timeQuantum;
        return;
      }
      this.timeQuantum = val;
      this.saveState();
      this.refreshAll();
    });

    // Simulation playback controls
    this.dom.btnStartSim.addEventListener('click', () => this.simulationEngine.start());
    this.dom.btnPauseSim.addEventListener('click', () => this.simulationEngine.pause());
    this.dom.btnResumeSim.addEventListener('click', () => this.simulationEngine.resume());
    this.dom.btnResetSim.addEventListener('click', () => this.simulationEngine.reset());

    this.dom.selectSpeed.addEventListener('change', (e) => {
      const speed = parseFloat(e.target.value);
      this.simulationSpeed = speed;
      this.simulationEngine.setSpeed(speed);
    });

    // AI apply button
    this.dom.btnApplyAiRecommendation.addEventListener('click', () => {
      const rec = generateRecommendation(this.processes, this.timeQuantum);
      if (rec && rec.recommendedAlgorithm) {
        this.setAlgorithm(rec.recommendedAlgorithm);
        if (rec.recommendedAlgorithm === 'RR' && rec.suggestedQuantum) {
          this.timeQuantum = rec.suggestedQuantum;
          this.dom.inputQuantum.value = rec.suggestedQuantum;
        }
        this.showToast(`Applied ${rec.recommendedAlgorithm} as recommended!`, 'info');
      }
    });

    // Keyboard enter on inputs
    [this.dom.inputPid, this.dom.inputArrival, this.dom.inputBurst, this.dom.inputPriority].forEach(input => {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.handleSaveProcess();
        }
      });
    });
  }

  /* ------------------- LocalStorage & State ------------------- */
  saveState() {
    try {
      const data = {
        processes: this.processes,
        selectedAlgorithm: this.selectedAlgorithm,
        timeQuantum: this.timeQuantum,
        simulationSpeed: this.simulationSpeed
      };
      localStorage.setItem('cpu_sim_state', JSON.stringify(data));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  loadState() {
    try {
      const saved = localStorage.getItem('cpu_sim_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.processes) && parsed.processes.length > 0) {
          this.processes = parsed.processes;
          this.selectedAlgorithm = parsed.selectedAlgorithm || 'FCFS';
          this.timeQuantum = parsed.timeQuantum || 2;
          this.simulationSpeed = parsed.simulationSpeed || 1.0;
          this.dom.inputQuantum.value = this.timeQuantum;
          this.dom.selectSpeed.value = String(this.simulationSpeed);
          return;
        }
      }
    } catch (e) {
      console.warn('LocalStorage load failed:', e);
    }

    // Default fallback
    this.processes = JSON.parse(JSON.stringify(PRESETS.standard));
  }

  /* ------------------- Algorithm Switching ------------------- */
  setAlgorithm(algo) {
    this.selectedAlgorithm = algo;
    this.dom.algoPills.forEach(p => {
      p.classList.toggle('active', p.dataset.algo === algo);
    });

    // Show/hide quantum input
    const isRR = (algo === 'RR');
    this.dom.quantumContainer.style.display = isRR ? 'flex' : 'none';

    this.saveState();
    this.refreshAll();
  }

  /* ------------------- Process Management ------------------- */
  handleSaveProcess() {
    const rawPid = this.dom.inputPid.value.trim();
    const arrival = parseInt(this.dom.inputArrival.value, 10);
    const burst = parseInt(this.dom.inputBurst.value, 10);
    const priority = parseInt(this.dom.inputPriority.value, 10);

    // Validations
    if (!rawPid) {
      this.showToast('Process ID cannot be empty.', 'error');
      this.dom.inputPid.focus();
      return;
    }

    if (isNaN(arrival) || arrival < 0) {
      this.showToast('Arrival Time must be a non-negative integer (≥ 0).', 'error');
      this.dom.inputArrival.focus();
      return;
    }

    if (isNaN(burst) || burst <= 0) {
      this.showToast('Burst Time must be a positive integer (> 0).', 'error');
      this.dom.inputBurst.focus();
      return;
    }

    if (isNaN(priority)) {
      this.showToast('Priority must be a valid integer.', 'error');
      this.dom.inputPriority.focus();
      return;
    }

    if (this.editingPid) {
      // Check if renamed PID conflicts with existing
      if (rawPid !== this.editingPid && this.processes.some(p => p.pid === rawPid)) {
        this.showToast(`Process ID "${rawPid}" already exists.`, 'error');
        return;
      }

      const idx = this.processes.findIndex(p => p.pid === this.editingPid);
      if (idx !== -1) {
        this.processes[idx] = { pid: rawPid, arrivalTime: arrival, burstTime: burst, priority };
        this.showToast(`Updated Process ${rawPid}.`, 'success');
      }
      this.editingPid = null;
      this.dom.btnAddProcess.textContent = 'Add Process';
    } else {
      // Adding new process
      if (this.processes.some(p => p.pid === rawPid)) {
        this.showToast(`Process ID "${rawPid}" already exists. Use a unique ID.`, 'error');
        return;
      }

      this.processes.push({
        pid: rawPid,
        arrivalTime: arrival,
        burstTime: burst,
        priority
      });
      this.showToast(`Added Process ${rawPid}.`, 'success');
    }

    // Auto-generate next suggested PID
    this.suggestNextPid();
    this.saveState();
    this.refreshAll();
  }

  suggestNextPid() {
    this.dom.inputArrival.value = '0';
    this.dom.inputBurst.value = '4';
    this.dom.inputPriority.value = '1';

    let count = this.processes.length + 1;
    while (this.processes.some(p => p.pid === `P${count}`)) {
      count++;
    }
    this.dom.inputPid.value = `P${count}`;
  }

  handleEditProcess(pid) {
    const proc = this.processes.find(p => p.pid === pid);
    if (!proc) return;

    this.dom.inputPid.value = proc.pid;
    this.dom.inputArrival.value = proc.arrivalTime;
    this.dom.inputBurst.value = proc.burstTime;
    this.dom.inputPriority.value = proc.priority;

    this.editingPid = pid;
    this.dom.btnAddProcess.textContent = 'Update Process';
    this.dom.inputPid.focus();
  }

  handleDeleteProcess(pid) {
    this.processes = this.processes.filter(p => p.pid !== pid);
    if (this.editingPid === pid) {
      this.editingPid = null;
      this.dom.btnAddProcess.textContent = 'Add Process';
      this.suggestNextPid();
    }
    this.showToast(`Deleted Process ${pid}.`, 'info');
    this.saveState();
    this.refreshAll();
  }

  handleClearAll() {
    if (this.processes.length === 0) return;
    this.processes = [];
    this.editingPid = null;
    this.dom.btnAddProcess.textContent = 'Add Process';
    this.suggestNextPid();
    this.showToast('Cleared all processes.', 'info');
    this.saveState();
    this.refreshAll();
  }

  handleLoadPreset() {
    const key = this.dom.presetSelect ? this.dom.presetSelect.value : 'standard';
    const preset = PRESETS[key] || PRESETS.standard;
    this.processes = JSON.parse(JSON.stringify(preset));
    this.editingPid = null;
    this.dom.btnAddProcess.textContent = 'Add Process';
    this.suggestNextPid();
    this.showToast(`Loaded sample dataset: ${key.toUpperCase()}.`, 'success');
    this.saveState();
    this.refreshAll();
  }

  /* ------------------- Render & Refresh ------------------- */
  refreshAll() {
    this.renderProcessTable();
    this.executeSchedule();
    this.renderSimulationMonitorInitial();
    this.renderPerformanceSection();
    this.renderComparisonSection();
    this.renderAIRecommendation();
  }

  renderProcessTable() {
    const tbody = this.dom.processTableBody;
    tbody.innerHTML = '';

    if (this.processes.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-dim); padding: 1.5rem;">No processes added. Click "Load Sample Data" or add one below.</td></tr>`;
      return;
    }

    this.processes.forEach(p => {
      const tr = document.createElement('tr');
      const color = getProcessColor(p.pid);

      tr.innerHTML = `
        <td>
          <span class="process-badge" style="background-color: ${color.bg}; color: ${color.text}; border: 1px solid ${color.border};">
            ${p.pid}
          </span>
        </td>
        <td>${p.arrivalTime} ms</td>
        <td>${p.burstTime} ms</td>
        <td><span style="font-weight: 600; color: #cbd5e1;">${p.priority}</span></td>
        <td>
          <div class="action-buttons">
            <button class="btn-icon edit" title="Edit ${p.pid}" data-pid="${p.pid}">
              <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button class="btn-icon delete" title="Delete ${p.pid}" data-pid="${p.pid}">
              <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-icon.edit').addEventListener('click', () => this.handleEditProcess(p.pid));
      tr.querySelector('.btn-icon.delete').addEventListener('click', () => this.handleDeleteProcess(p.pid));

      tbody.appendChild(tr);
    });
  }

  executeSchedule() {
    this.currentScheduleResult = runAlgorithm(
      this.selectedAlgorithm,
      this.processes,
      this.timeQuantum
    );

    // Render Gantt
    renderGanttChart(this.dom.ganttContainer, this.currentScheduleResult.timeline);

    // Load into simulation engine
    this.simulationEngine.load(this.currentScheduleResult, this.processes);
  }

  renderSimulationMonitorInitial() {
    this.dom.simClockVal.textContent = '0 ms';
    this.dom.cpuProcName.textContent = 'IDLE';
    this.dom.cpuProcName.className = 'cpu-proc-name idle';
    this.dom.cpuSubtext.textContent = 'CPU is waiting for simulation start';
    this.dom.cpuCoreCard.classList.remove('running');

    this.dom.readyQueueChips.innerHTML = '<span class="queue-empty-text">Queue is empty</span>';
    this.dom.completedChips.innerHTML = '<span class="queue-empty-text">None completed</span>';
  }

  handleSimulationTick(state) {
    this.dom.simClockVal.textContent = `${state.currentTime} ms`;

    // CPU Active Card
    if (state.isIdle || !state.activePid) {
      this.dom.cpuProcName.textContent = 'IDLE';
      this.dom.cpuProcName.className = 'cpu-proc-name idle';
      this.dom.cpuSubtext.textContent = 'CPU Idle (No process arrived / ready)';
      this.dom.cpuCoreCard.classList.remove('running');
    } else {
      const color = getProcessColor(state.activePid);
      this.dom.cpuProcName.textContent = state.activePid;
      this.dom.cpuProcName.className = 'cpu-proc-name';
      this.dom.cpuProcName.style.color = color.border;
      this.dom.cpuSubtext.textContent = `Executing slice (${state.runningSlice?.start}ms → ${state.runningSlice?.end}ms)`;
      this.dom.cpuCoreCard.classList.add('running');
    }

    // Ready Queue Chips
    const rqContainer = this.dom.readyQueueChips;
    rqContainer.innerHTML = '';
    if (state.readyQueue.length === 0) {
      rqContainer.innerHTML = '<span class="queue-empty-text">Queue is empty</span>';
    } else {
      state.readyQueue.forEach(p => {
        const color = getProcessColor(p.pid);
        const chip = document.createElement('div');
        chip.className = 'queue-chip';
        chip.innerHTML = `
          <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${color.border};"></span>
          <span>${p.pid}</span>
          <span style="font-size:0.7rem; color:var(--text-dim);">(BT:${p.burstTime})</span>
        `;
        rqContainer.appendChild(chip);
      });
    }

    // Completed List Chips
    const compContainer = this.dom.completedChips;
    compContainer.innerHTML = '';
    if (state.completedList.length === 0) {
      compContainer.innerHTML = '<span class="queue-empty-text">None completed</span>';
    } else {
      state.completedList.forEach(p => {
        const chip = document.createElement('div');
        chip.className = 'queue-chip completed';
        chip.innerHTML = `
          <span>✓ ${p.pid}</span>
          <span style="font-size:0.7rem; color:#6ee7b7;">[CT:${p.completionTime}ms]</span>
        `;
        compContainer.appendChild(chip);
      });
    }
  }

  handleSimulationStateChange(state) {
    const isRunning = (state === 'RUNNING');
    const isPaused = (state === 'PAUSED');

    this.dom.btnStartSim.disabled = isRunning;
    this.dom.btnPauseSim.disabled = !isRunning;
    this.dom.btnResumeSim.disabled = !isPaused;
  }

  renderPerformanceSection() {
    const res = this.currentScheduleResult;
    const metrics = res.metrics;

    // Stat Cards
    this.dom.statTotalTime.innerHTML = `${metrics.totalExecutionTime} <span class="stat-unit">ms</span>`;
    this.dom.statAvgWT.innerHTML = `${metrics.avgWaitingTime} <span class="stat-unit">ms</span>`;
    this.dom.statAvgTAT.innerHTML = `${metrics.avgTurnaroundTime} <span class="stat-unit">ms</span>`;
    this.dom.statAvgRT.innerHTML = `${metrics.avgResponseTime} <span class="stat-unit">ms</span>`;
    this.dom.statCpuUtil.innerHTML = `${metrics.cpuUtilization} <span class="stat-unit">%</span>`;
    this.dom.statThroughput.innerHTML = `${metrics.throughput} <span class="stat-unit">proc/ms</span>`;

    // Process Metrics Table
    const tbody = this.dom.metricsTableBody;
    tbody.innerHTML = '';

    if (res.processResults.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color: var(--text-dim); padding: 1.5rem;">No data available.</td></tr>`;
      return;
    }

    res.processResults.forEach(p => {
      const color = getProcessColor(p.pid);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <span class="process-badge" style="background-color: ${color.bg}; color: ${color.text}; border: 1px solid ${color.border};">
            ${p.pid}
          </span>
        </td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.priority}</td>
        <td style="font-weight: 600; color: var(--accent-cyan);">${p.completionTime}</td>
        <td style="font-weight: 600;">${p.turnaroundTime}</td>
        <td style="font-weight: 600; color: ${p.waitingTime === 0 ? 'var(--accent-emerald)' : 'inherit'};">${p.waitingTime}</td>
        <td style="font-weight: 600;">${p.responseTime}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  renderComparisonSection() {
    const benchmark = {
      FCFS: runAlgorithm('FCFS', this.processes, this.timeQuantum),
      SJF: runAlgorithm('SJF', this.processes, this.timeQuantum),
      PRIORITY: runAlgorithm('PRIORITY', this.processes, this.timeQuantum),
      RR: runAlgorithm('RR', this.processes, this.timeQuantum)
    };

    const tbody = this.dom.comparisonTableBody;
    tbody.innerHTML = '';

    const algos = [
      { key: 'FCFS', label: 'First-Come First-Served' },
      { key: 'SJF', label: 'Shortest Job First (Non-Preemptive)' },
      { key: 'PRIORITY', label: 'Priority Scheduling (Non-Preemptive)' },
      { key: 'RR', label: `Round Robin (Quantum = ${this.timeQuantum})` }
    ];

    // Find best performers
    const minWT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgWaitingTime));
    const minTAT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgTurnaroundTime));
    const minRT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgResponseTime));

    algos.forEach(a => {
      const m = benchmark[a.key].metrics;
      const isBestWT = (m.avgWaitingTime === minWT && this.processes.length > 0);
      const isBestTAT = (m.avgTurnaroundTime === minTAT && this.processes.length > 0);
      const isBestRT = (m.avgResponseTime === minRT && this.processes.length > 0);

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight: 600; color: #fff;">
          ${a.label}
          ${a.key === this.selectedAlgorithm ? '<span style="font-size:0.7rem; color:var(--accent-blue); margin-left:0.4rem;">(Active)</span>' : ''}
        </td>
        <td>
          ${m.avgWaitingTime} ms
          ${isBestWT ? '<span class="best-badge">★ Best WT</span>' : ''}
        </td>
        <td>
          ${m.avgTurnaroundTime} ms
          ${isBestTAT ? '<span class="best-badge">★ Best TAT</span>' : ''}
        </td>
        <td>
          ${m.avgResponseTime} ms
          ${isBestRT ? '<span class="best-badge">★ Best RT</span>' : ''}
        </td>
        <td>${m.totalExecutionTime} ms</td>
        <td>${m.cpuUtilization}%</td>
      `;
      tbody.appendChild(tr);
    });

    // Render Chart.js
    renderComparisonChart(this.dom.comparisonChartCanvas, benchmark);
  }

  renderAIRecommendation() {
    const rec = generateRecommendation(this.processes, this.timeQuantum);

    this.dom.aiAlgoName.textContent = rec.recommendedAlgorithm;
    this.dom.aiConfidenceText.textContent = `${rec.confidence}% Confidence`;
    this.dom.aiConfidenceTrack.style.width = `${rec.confidence}%`;
    this.dom.aiSummaryText.textContent = rec.summary;

    // Key factors
    this.dom.aiFactorsList.innerHTML = '';
    rec.keyFactors.forEach(factor => {
      const div = document.createElement('div');
      div.className = 'ai-factor-item';
      div.textContent = factor;
      this.dom.aiFactorsList.appendChild(div);
    });

    // Advantages
    this.dom.aiProsList.innerHTML = '';
    rec.advantages.forEach(adv => {
      const li = document.createElement('li');
      li.textContent = adv;
      this.dom.aiProsList.appendChild(li);
    });

    // Limitations
    this.dom.aiConsList.innerHTML = '';
    rec.limitations.forEach(lim => {
      const li = document.createElement('li');
      li.textContent = lim;
      this.dom.aiConsList.appendChild(li);
    });
  }

  showToast(message, type = 'info') {
    const container = this.dom.toastContainer;
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = '<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#10b981"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>';
    } else if (type === 'error') {
      iconSvg = '<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#f43f5e"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>';
    } else {
      iconSvg = '<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#3b82f6"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
    }

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
}

// Boot application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new AppController();
  app.init();
});
