/**
 * CPU Scheduling Simulator - Main Application Controller
 */

import { runAlgorithm } from './algorithms.js';
import { renderGanttChart, getProcessColor, updateGanttPlayhead } from './gantt.js';
import { SimulationEngine } from './simulation.js';
import { renderComparisonChart } from './charts.js';
import { generateRecommendation } from './aiRecommender.js';
import { SimulatorChatbot } from './chatbot.js';

// Benchmark Presets for Questions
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
    this.processes = []; // Always 0 processes initially on launch
    this.selectedAlgorithm = 'FCFS';
    this.timeQuantum = 2;
    this.contextSwitchOverhead = 0;
    this.enableAging = false;
    this.simulationSpeed = 1.0;
    this.isCtGiven = false; // When true, user can directly input Completion Time

    this.currentScheduleResult = null;
    this.currentRecommendation = null;
    this.simulationEngine = null;
    this.chatbot = null;

    this.dom = {};
  }

  init() {
    this.cacheDom();
    this.initSimulationEngine();
    this.bindEvents();
    this.loadState();
    this.updateAlgorithmColumnVisibility();
    this.refreshAll();
    this.initChatbot();
    this.initNavScrollSpy();
  }

  cacheDom() {
    this.dom = {
      // Process in-table inputs & dynamic headers
      processTableBody: document.getElementById('processTableBody'),
      btnAddRowTop: document.getElementById('btnAddRowTop'),
      quickPid: document.getElementById('quickPid'),
      quickArrival: document.getElementById('quickArrival'),
      quickBurst: document.getElementById('quickBurst'),
      quickPriority: document.getElementById('quickPriority'),
      quickCt: document.getElementById('quickCt'),
      tdQuickCt: document.getElementById('tdQuickCt'),
      btnAddProcess: document.getElementById('btnAddProcess'),
      btnClearAll: document.getElementById('btnClearAll'),
      btnLoadSample: document.getElementById('btnLoadSample'),
      presetSelect: document.getElementById('presetSelect'),

      // CT Given in Question toggle
      toggleCtGiven: document.getElementById('toggleCtGiven'),
      lblToggleCtGiven: document.getElementById('lblToggleCtGiven'),

      // Dynamic column headers & footers
      thPid: document.getElementById('thPid'),
      thArrival: document.getElementById('thArrival'),
      thBurst: document.getElementById('thBurst'),
      thPriority: document.getElementById('thPriority'),
      thCompletion: document.getElementById('thCompletion'),
      thTat: document.getElementById('thTat'),
      thWt: document.getElementById('thWt'),
      thAction: document.getElementById('thAction'),
      tdQuickPriority: document.getElementById('tdQuickPriority'),
      perfThPriority: document.getElementById('perfThPriority'),
      tableSubtitle: document.getElementById('tableSubtitle'),
      tableTipText: document.getElementById('tableTipText'),

      // Algorithm controls
      algoPills: document.querySelectorAll('.algo-pill'),
      quantumContainer: document.getElementById('quantumContainer'),
      inputQuantum: document.getElementById('inputQuantum'),
      inputCsOverhead: document.getElementById('inputCsOverhead'),
      agingContainer: document.getElementById('agingContainer'),
      toggleAging: document.getElementById('toggleAging'),
      btnExportCsv: document.getElementById('btnExportCsv'),
      btnPrintReport: document.getElementById('btnPrintReport'),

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
      mlProbGrid: document.getElementById('mlProbGrid'),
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
        this.showToast('Simulation finished.', 'success');
      }
    });
  }

  bindEvents() {
    // CT Given in question toggle
    if (this.dom.toggleCtGiven) {
      this.dom.toggleCtGiven.addEventListener('change', (e) => {
        this.isCtGiven = e.target.checked;
        if (this.dom.lblToggleCtGiven) {
          this.dom.lblToggleCtGiven.classList.toggle('active', this.isCtGiven);
        }
        if (this.dom.quickCt) {
          this.dom.quickCt.disabled = !this.isCtGiven;
          this.dom.quickCt.placeholder = this.isCtGiven ? 'CT' : 'Auto';
          this.dom.quickCt.style.opacity = this.isCtGiven ? '1' : '0.65';
        }
        this.updateAlgorithmColumnVisibility();
        this.refreshAll();
        if (this.isCtGiven) {
          this.showToast('Enabled: Completion Time (CT) can now be entered directly in the table.', 'info');
        } else {
          this.showToast('Reverted: Completion Time is calculated automatically by algorithm.', 'info');
        }
      });
    }

    // Add row buttons
    if (this.dom.btnAddRowTop) {
      this.dom.btnAddRowTop.addEventListener('click', () => this.handleAddNewRow());
    }
    if (this.dom.btnAddProcess) {
      this.dom.btnAddProcess.addEventListener('click', () => this.handleQuickAdd());
    }

    // Presets and Clear
    if (this.dom.btnClearAll) {
      this.dom.btnClearAll.addEventListener('click', () => this.handleClearAll());
    }
    if (this.dom.btnLoadSample) {
      this.dom.btnLoadSample.addEventListener('click', () => this.handleLoadPreset());
    }
    if (this.dom.presetSelect) {
      this.dom.presetSelect.addEventListener('change', () => this.handleLoadPreset());
    }

    // Algorithm selection
    this.dom.algoPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const algo = pill.dataset.algo;
        if (algo) {
          this.setAlgorithm(algo);
        }
      });
    });

    // Time quantum input
    if (this.dom.inputQuantum) {
      this.dom.inputQuantum.addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        if (isNaN(val) || val <= 0) {
          this.showToast('Time Quantum must be a positive integer (> 0).', 'error');
          this.dom.inputQuantum.value = this.timeQuantum;
          return;
        }
        this.timeQuantum = val;
        this.updateAlgorithmColumnVisibility();
        this.saveState();
        this.recalculateTelemetry();
      });
    }

    // Context Switch Overhead input
    if (this.dom.inputCsOverhead) {
      this.dom.inputCsOverhead.addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        if (isNaN(val) || val < 0) {
          this.showToast('Context Switch Overhead must be >= 0 ms.', 'error');
          this.dom.inputCsOverhead.value = this.contextSwitchOverhead;
          return;
        }
        this.contextSwitchOverhead = val;
        this.saveState();
        this.recalculateTelemetry();
      });
    }

    // Aging toggle
    if (this.dom.toggleAging) {
      this.dom.toggleAging.addEventListener('change', (e) => {
        this.enableAging = e.target.checked;
        if (this.dom.agingContainer) {
          this.dom.agingContainer.classList.toggle('active', this.enableAging);
        }
        this.saveState();
        this.recalculateTelemetry();
      });
    }

    // Export CSV & Print Report
    if (this.dom.btnExportCsv) {
      this.dom.btnExportCsv.addEventListener('click', () => this.exportCsv());
    }
    if (this.dom.btnPrintReport) {
      this.dom.btnPrintReport.addEventListener('click', () => window.print());
    }

    // Simulation playback controls with automatic smooth scroll
    if (this.dom.btnStartSim) {
      this.dom.btnStartSim.addEventListener('click', () => {
        if (this.processes.length === 0) {
          this.showToast('Please add processes to the table before running the simulation.', 'error');
          return;
        }

        // Automatic smooth scroll to the simulation section
        const simSection = document.getElementById('simulation');
        if (simSection) {
          simSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        this.simulationEngine.start();
      });
    }

    if (this.dom.btnPauseSim) {
      this.dom.btnPauseSim.addEventListener('click', () => this.simulationEngine.pause());
    }
    if (this.dom.btnResumeSim) {
      this.dom.btnResumeSim.addEventListener('click', () => {
        const simSection = document.getElementById('simulation');
        if (simSection) {
          simSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        this.simulationEngine.resume();
      });
    }
    if (this.dom.btnResetSim) {
      this.dom.btnResetSim.addEventListener('click', () => this.simulationEngine.reset());
    }

    if (this.dom.selectSpeed) {
      this.dom.selectSpeed.addEventListener('change', (e) => {
        const speed = parseFloat(e.target.value);
        this.simulationSpeed = speed;
        this.simulationEngine.setSpeed(speed);
      });
    }

    // AI apply button
    if (this.dom.btnApplyAiRecommendation) {
      this.dom.btnApplyAiRecommendation.addEventListener('click', () => {
        if (this.processes.length === 0) {
          this.showToast('Please add processes first.', 'info');
          return;
        }
        const rec = generateRecommendation(this.processes, this.timeQuantum, this.getAlgorithmOptions());
        if (rec && rec.recommendedAlgorithm && rec.recommendedAlgorithm !== '—') {
          this.setAlgorithm(rec.recommendedAlgorithm);
          if (rec.recommendedAlgorithm === 'RR' && rec.suggestedQuantum) {
            this.timeQuantum = rec.suggestedQuantum;
            if (this.dom.inputQuantum) this.dom.inputQuantum.value = rec.suggestedQuantum;
          }
          this.showToast(`Applied ${rec.recommendedAlgorithm} as recommended!`, 'info');
        }
      });
    }

    // Enter key on quick inputs
    [this.dom.quickPid, this.dom.quickArrival, this.dom.quickBurst, this.dom.quickPriority, this.dom.quickCt].forEach(input => {
      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            this.handleQuickAdd();
          }
        });
      }
    });
  }

  /* ------------------- Initial Launch & State ------------------- */
  loadState() {
    this.processes = [];
    this.selectedAlgorithm = 'FCFS';
    this.timeQuantum = 2;
    this.contextSwitchOverhead = 0;
    this.enableAging = false;
    this.simulationSpeed = 1.0;
    this.isCtGiven = false;

    try {
      const saved = localStorage.getItem('cpu_sim_state_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.processes)) this.processes = parsed.processes;
        if (parsed.selectedAlgorithm) this.selectedAlgorithm = parsed.selectedAlgorithm;
        if (parsed.timeQuantum) this.timeQuantum = Math.max(1, Number(parsed.timeQuantum) || 2);
        if (parsed.contextSwitchOverhead !== undefined) this.contextSwitchOverhead = Math.max(0, Number(parsed.contextSwitchOverhead) || 0);
        if (parsed.enableAging !== undefined) this.enableAging = Boolean(parsed.enableAging);
        if (parsed.simulationSpeed) this.simulationSpeed = Number(parsed.simulationSpeed) || 1.0;
        if (parsed.isCtGiven !== undefined) this.isCtGiven = Boolean(parsed.isCtGiven);
      }
    } catch (e) {
      // Ignore storage errors
    }

    this.dom.algoPills.forEach(p => {
      p.classList.toggle('active', p.dataset.algo === this.selectedAlgorithm);
    });
    if (this.dom.quantumContainer) {
      this.dom.quantumContainer.style.display = this.selectedAlgorithm === 'RR' ? 'flex' : 'none';
    }
    if (this.dom.agingContainer) {
      this.dom.agingContainer.style.display = this.selectedAlgorithm === 'PRIORITY_PREEMPTIVE' ? 'inline-flex' : 'none';
      this.dom.agingContainer.classList.toggle('active', this.enableAging);
    }
    if (this.dom.toggleAging) this.dom.toggleAging.checked = this.enableAging;
    if (this.dom.inputQuantum) this.dom.inputQuantum.value = this.timeQuantum;
    if (this.dom.inputCsOverhead) this.dom.inputCsOverhead.value = this.contextSwitchOverhead;
    if (this.dom.selectSpeed) this.dom.selectSpeed.value = Number(this.simulationSpeed).toFixed(1);
    if (this.dom.toggleCtGiven) this.dom.toggleCtGiven.checked = this.isCtGiven;
    if (this.dom.lblToggleCtGiven) this.dom.lblToggleCtGiven.classList.toggle('active', this.isCtGiven);
    if (this.dom.quickCt) {
      this.dom.quickCt.disabled = !this.isCtGiven;
      this.dom.quickCt.placeholder = this.isCtGiven ? 'CT' : 'Auto';
      this.dom.quickCt.style.opacity = this.isCtGiven ? '1' : '0.65';
    }

    this.suggestNextQuickPid();
  }

  saveState() {
    try {
      const data = {
        processes: this.processes,
        selectedAlgorithm: this.selectedAlgorithm,
        timeQuantum: this.timeQuantum,
        contextSwitchOverhead: this.contextSwitchOverhead,
        enableAging: this.enableAging,
        simulationSpeed: this.simulationSpeed,
        isCtGiven: this.isCtGiven
      };
      localStorage.setItem('cpu_sim_state_v2', JSON.stringify(data));
    } catch (e) {
      // Ignore storage errors
    }
  }

  /* ------------------- Algorithm Switching ------------------- */
  setAlgorithm(algo) {
    this.selectedAlgorithm = algo;
    this.dom.algoPills.forEach(p => {
      p.classList.toggle('active', p.dataset.algo === algo);
    });

    if (this.dom.quantumContainer) {
      this.dom.quantumContainer.style.display = (algo === 'RR') ? 'flex' : 'none';
    }
    if (this.dom.agingContainer) {
      this.dom.agingContainer.style.display = (algo === 'PRIORITY_PREEMPTIVE') ? 'inline-flex' : 'none';
    }

    this.updateAlgorithmColumnVisibility();
    this.saveState();
    this.refreshAll();
  }

  updateAlgorithmColumnVisibility() {
    const isPriority = (this.selectedAlgorithm === 'PRIORITY' || this.selectedAlgorithm === 'PRIORITY_PREEMPTIVE' || this.selectedAlgorithm === 'AI_ADAPTIVE');

    // Process Table Header Visibility
    if (this.dom.thPriority) {
      this.dom.thPriority.style.display = isPriority ? '' : 'none';
    }
    if (this.dom.tdQuickPriority) {
      this.dom.tdQuickPriority.style.display = isPriority ? '' : 'none';
    }
    if (this.dom.perfThPriority) {
      this.dom.perfThPriority.style.display = isPriority ? '' : 'none';
    }

    // Dynamic Subtitle and Helpful Tips
    if (this.dom.tableSubtitle && this.dom.tableTipText) {
      if (this.isCtGiven) {
        this.dom.tableSubtitle.textContent = 'Mode: Completion Time Given — Enter AT, BT, and CT directly to calculate Turnaround & Waiting times';
        this.dom.tableTipText.innerHTML = '💡 <strong>CT Given Mode:</strong> Enter the Completion Time provided in your question. TAT (CT - AT) and WT (TAT - BT) are computed immediately.';
      } else {
        switch (this.selectedAlgorithm) {
          case 'FCFS':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT)';
            this.dom.tableTipText.innerHTML = '💡 <strong>FCFS Mode:</strong> Processes execute in order of Arrival Time (AT). Completion Time (CT), TAT, and WT calculate automatically.';
            break;
          case 'SJF':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT)';
            this.dom.tableTipText.innerHTML = '💡 <strong>SJF Mode:</strong> Arrived process with smallest Burst Time (BT) executes next. Completion Time (CT) is computed automatically.';
            break;
          case 'SRTF':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT)';
            this.dom.tableTipText.innerHTML = '💡 <strong>SRTF Mode (Preemptive SJF):</strong> Preempts the running process whenever a newly arrived process has a smaller remaining burst time.';
            break;
          case 'RR':
            this.dom.tableSubtitle.textContent = `Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT) [Time Quantum: ${this.timeQuantum} ms]`;
            this.dom.tableTipText.innerHTML = `💡 <strong>Round Robin Mode:</strong> Each process runs up to <strong>${this.timeQuantum} ms</strong> time quantum. Completion Time (CT) is derived from round-robin scheduling.`;
            break;
          case 'PRIORITY':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT), Priority (Lower number = Higher Priority)';
            this.dom.tableTipText.innerHTML = '💡 <strong>Priority Mode (Non-Preemptive):</strong> Enter Process Priority in the column (1 is highest priority). Completion Time (CT) is calculated based on priority.';
            break;
          case 'PRIORITY_PREEMPTIVE':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT), Priority (Lower number = Higher Priority)';
            this.dom.tableTipText.innerHTML = '💡 <strong>Priority Mode (Preemptive):</strong> Higher-priority arrivals preempt the CPU immediately. Toggle <strong>Enable Aging</strong> to prevent starvation.';
            break;
          case 'AI_ADAPTIVE':
            this.dom.tableSubtitle.textContent = 'Enter question processes: Process (PID), Arrival Time (AT), Burst Time (BT), Priority';
            this.dom.tableTipText.innerHTML = '💡 <strong>AI Adaptive Mode:</strong> Dynamically balances remaining burst, priority, waiting-time aging, and an adaptive time quantum.';
            break;
        }
      }
    }
  }

  /* ------------------- In-Table Process Management ------------------- */
  suggestNextQuickPid() {
    let count = 1;
    while (this.processes.some(p => p.pid === `P${count}`)) {
      count++;
    }
    if (this.dom.quickPid) this.dom.quickPid.value = `P${count}`;
    if (this.dom.quickArrival) this.dom.quickArrival.value = '0';
    if (this.dom.quickBurst) this.dom.quickBurst.value = '4';
    if (this.dom.quickPriority) this.dom.quickPriority.value = '1';
    if (this.dom.quickCt) this.dom.quickCt.value = '';
  }

  handleAddNewRow() {
    let count = 1;
    while (this.processes.some(p => p.pid === `P${count}`)) {
      count++;
    }
    const newPid = `P${count}`;
    const defaultArrival = this.processes.length > 0 ? (this.processes[this.processes.length - 1].arrivalTime + 1) : 0;

    const newProc = {
      pid: newPid,
      arrivalTime: defaultArrival,
      burstTime: 4,
      priority: 1
    };

    if (this.isCtGiven) {
      newProc.givenCt = defaultArrival + 4;
    }

    this.processes.push(newProc);

    this.suggestNextQuickPid();
    this.saveState();
    this.refreshAll();

    // Focus the burst time of the newly created row
    setTimeout(() => {
      const row = this.dom.processTableBody.querySelector(`tr[data-pid="${newPid}"] .proc-bt`);
      if (row) {
        row.focus();
        row.select();
      }
    }, 50);

    this.showToast(`Added process row ${newPid}.`, 'success');
  }

  handleQuickAdd() {
    const rawPid = (this.dom.quickPid ? this.dom.quickPid.value : '').trim();
    const arrival = parseInt(this.dom.quickArrival ? this.dom.quickArrival.value : '0', 10);
    const burst = parseInt(this.dom.quickBurst ? this.dom.quickBurst.value : '4', 10);
    const isPriority = (this.selectedAlgorithm === 'PRIORITY' || this.selectedAlgorithm === 'PRIORITY_PREEMPTIVE' || this.selectedAlgorithm === 'AI_ADAPTIVE');
    const priority = isPriority
      ? parseInt(this.dom.quickPriority ? this.dom.quickPriority.value : '1', 10)
      : 1;

    let givenCt = undefined;
    if (this.isCtGiven && this.dom.quickCt && this.dom.quickCt.value.trim() !== '') {
      givenCt = parseInt(this.dom.quickCt.value, 10);
      if (isNaN(givenCt) || givenCt < arrival) {
        this.showToast('Given Completion Time (CT) cannot be less than Arrival Time.', 'error');
        this.dom.quickCt.focus();
        return;
      }
    }

    if (!rawPid) {
      this.showToast('Process ID cannot be empty.', 'error');
      if (this.dom.quickPid) this.dom.quickPid.focus();
      return;
    }

    if (this.processes.some(p => p.pid.toLowerCase() === rawPid.toLowerCase())) {
      this.showToast(`Process ID "${rawPid}" already exists in table.`, 'error');
      if (this.dom.quickPid) this.dom.quickPid.focus();
      return;
    }

    if (isNaN(arrival) || arrival < 0) {
      this.showToast('Arrival Time (AT) must be ≥ 0.', 'error');
      if (this.dom.quickArrival) this.dom.quickArrival.focus();
      return;
    }

    if (isNaN(burst) || burst <= 0) {
      this.showToast('Burst Time (BT) must be > 0.', 'error');
      if (this.dom.quickBurst) this.dom.quickBurst.focus();
      return;
    }

    if (isPriority && isNaN(priority)) {
      this.showToast('Priority must be a valid integer.', 'error');
      if (this.dom.quickPriority) this.dom.quickPriority.focus();
      return;
    }

    const procObj = {
      pid: rawPid,
      arrivalTime: arrival,
      burstTime: burst,
      priority: isNaN(priority) ? 1 : priority
    };

    if (this.isCtGiven) {
      procObj.givenCt = givenCt !== undefined ? givenCt : (arrival + burst);
    }

    this.processes.push(procObj);

    this.suggestNextQuickPid();
    this.saveState();
    this.refreshAll();
    this.showToast(`Added process ${rawPid} to table.`, 'success');
  }

  handleDeleteProcess(pid) {
    this.processes = this.processes.filter(p => p.pid !== pid);
    this.suggestNextQuickPid();
    this.saveState();
    this.refreshAll();
    this.showToast(`Removed process ${pid}.`, 'info');
  }

  handleClearAll() {
    if (this.processes.length === 0) return;
    this.processes = [];
    this.suggestNextQuickPid();
    this.saveState();
    this.refreshAll();
    this.showToast('Cleared all processes. System reset to zero.', 'info');
  }

  handleLoadPreset() {
    const key = this.dom.presetSelect ? this.dom.presetSelect.value : 'standard';
    const preset = PRESETS[key] || PRESETS.standard;
    this.processes = JSON.parse(JSON.stringify(preset));
    this.suggestNextQuickPid();
    this.saveState();
    this.refreshAll();
    this.showToast(`Loaded question preset: ${key.toUpperCase()}.`, 'success');
  }

  /* ------------------- Render & Refresh ------------------- */
  refreshAll() {
    this.executeSchedule();
    this.renderProcessTable();
    this.renderSimulationMonitorInitial();
    this.renderPerformanceSection();
    this.renderComparisonSection();
    this.renderAIRecommendation();
  }

  renderProcessTable() {
    const tbody = this.dom.processTableBody;
    if (!tbody) return;
    tbody.innerHTML = '';

    const isPriority = (this.selectedAlgorithm === 'PRIORITY' || this.selectedAlgorithm === 'PRIORITY_PREEMPTIVE' || this.selectedAlgorithm === 'AI_ADAPTIVE');
    const colSpan = isPriority ? 8 : 7;

    if (this.processes.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="${colSpan}" class="empty-table-cell">
            <div class="empty-table-msg">
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>No processes added yet. Click <strong>"+ Add Process Row"</strong> or enter values below to input your question.</span>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    const scheduledResults = this.currentScheduleResult?.processResults || [];

    this.processes.forEach(p => {
      const color = getProcessColor(p.pid);
      const res = scheduledResults.find(r => r.pid === p.pid);

      const ctVal = this.isCtGiven 
        ? (p.givenCt !== undefined ? p.givenCt : (res ? res.completionTime : (p.arrivalTime + p.burstTime)))
        : (res ? res.completionTime : 0);

      const tatVal = res ? res.turnaroundTime : Math.max(0, ctVal - p.arrivalTime);
      const wtVal = res ? res.waitingTime : Math.max(0, tatVal - p.burstTime);

      const tr = document.createElement('tr');
      tr.dataset.pid = p.pid;

      tr.innerHTML = `
        <td>
          <span class="process-badge" style="background-color: ${color.bg}; color: ${color.text}; border: 1px solid ${color.border};">
            ${p.pid}
          </span>
        </td>
        <td>
          <input type="number" min="0" class="table-cell-input proc-at" data-pid="${p.pid}" value="${p.arrivalTime}" title="Arrival Time">
        </td>
        <td>
          <input type="number" min="1" class="table-cell-input proc-bt" data-pid="${p.pid}" value="${p.burstTime}" title="Burst Time">
        </td>
        <td class="col-priority" style="display: ${isPriority ? '' : 'none'};">
          <input type="number" class="table-cell-input proc-prio" data-pid="${p.pid}" value="${p.priority}" title="Priority">
        </td>
        <td>
          ${this.isCtGiven 
            ? `<input type="number" min="0" class="table-cell-input proc-ct" data-pid="${p.pid}" value="${ctVal}" title="Given Completion Time" placeholder="CT">`
            : `<span class="cell-result-badge cyan proc-ct-badge">${ctVal} ms</span>`
          }
        </td>
        <td>
          <span class="cell-result-badge proc-tat-badge">${tatVal} ms</span>
        </td>
        <td>
          <span class="cell-result-badge emerald proc-wt-badge">${wtVal} ms</span>
        </td>
        <td style="text-align: center;">
          <button class="btn-icon delete" title="Remove ${p.pid}" data-pid="${p.pid}">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </td>
      `;

      // Live In-Cell Input Listeners
      const atInput = tr.querySelector('.proc-at');
      const btInput = tr.querySelector('.proc-bt');
      const prioInput = tr.querySelector('.proc-prio');
      const ctInput = tr.querySelector('.proc-ct');
      const delBtn = tr.querySelector('.btn-icon.delete');

      const handleCellChange = (clampInputs = false) => {
        const atVal = parseInt(atInput.value, 10);
        const btVal = parseInt(btInput.value, 10);
        const prioVal = parseInt(prioInput.value, 10);

        p.arrivalTime = isNaN(atVal) || atVal < 0 ? 0 : atVal;
        p.burstTime = isNaN(btVal) || btVal <= 0 ? 1 : btVal;
        p.priority = isNaN(prioVal) ? 1 : prioVal;

        if (this.isCtGiven && ctInput) {
          const rawCt = parseInt(ctInput.value, 10);
          p.givenCt = isNaN(rawCt) ? (p.arrivalTime + p.burstTime) : rawCt;
          if (clampInputs) ctInput.value = p.givenCt;
        }

        if (clampInputs) {
          atInput.value = p.arrivalTime;
          btInput.value = p.burstTime;
          prioInput.value = p.priority;
        }

        this.saveState();
        this.recalculateTelemetry(true);
      };

      atInput.addEventListener('input', () => handleCellChange(false));
      btInput.addEventListener('input', () => handleCellChange(false));
      if (prioInput) prioInput.addEventListener('input', () => handleCellChange(false));
      if (ctInput) ctInput.addEventListener('input', () => handleCellChange(false));

      atInput.addEventListener('change', () => handleCellChange(true));
      btInput.addEventListener('change', () => handleCellChange(true));
      if (prioInput) prioInput.addEventListener('change', () => handleCellChange(true));
      if (ctInput) ctInput.addEventListener('change', () => handleCellChange(true));

      delBtn.addEventListener('click', () => this.handleDeleteProcess(p.pid));

      tbody.appendChild(tr);
    });
  }

  recalculateTelemetry(updateTableBadgesOnly = false) {
    this.executeSchedule();

    if (updateTableBadgesOnly && !this.isCtGiven) {
      // Just update CT, TAT, WT badges in place so user typing doesn't lose focus
      const scheduledResults = this.currentScheduleResult?.processResults || [];
      scheduledResults.forEach(res => {
        const row = this.dom.processTableBody.querySelector(`tr[data-pid="${res.pid}"]`);
        if (row) {
          const ctBadge = row.querySelector('.proc-ct-badge');
          const tatBadge = row.querySelector('.proc-tat-badge');
          const wtBadge = row.querySelector('.proc-wt-badge');
          if (ctBadge) ctBadge.textContent = `${res.completionTime} ms`;
          if (tatBadge) tatBadge.textContent = `${res.turnaroundTime} ms`;
          if (wtBadge) wtBadge.textContent = `${res.waitingTime} ms`;
        }
      });
    }

    this.renderSimulationMonitorInitial();
    this.renderPerformanceSection();
    this.renderComparisonSection();
    this.renderAIRecommendation();
  }

  getAlgorithmOptions() {
    return {
      contextSwitchOverhead: this.contextSwitchOverhead,
      enableAging: this.enableAging
    };
  }

  executeSchedule() {
    if (this.isCtGiven && this.processes.length > 0) {
      this.currentScheduleResult = this.computeScheduleFromGivenCt();
    } else {
      this.currentScheduleResult = runAlgorithm(
        this.selectedAlgorithm,
        this.processes,
        this.timeQuantum,
        this.getAlgorithmOptions()
      );
    }

    // Render Gantt
    renderGanttChart(this.dom.ganttContainer, this.currentScheduleResult.timeline);

    // Load into simulation engine
    this.simulationEngine.load(this.currentScheduleResult, this.processes);
  }

  /**
   * Generates mathematical schedule when Completion Times are directly given in the question.
   */
  computeScheduleFromGivenCt() {
    if (!this.processes || this.processes.length === 0) {
      return {
        timeline: [],
        processResults: [],
        metrics: {
          avgWaitingTime: 0,
          avgTurnaroundTime: 0,
          avgResponseTime: 0,
          totalExecutionTime: 0,
          cpuUtilization: 0,
          throughput: 0
        }
      };
    }

    const sorted = [...this.processes].sort((a, b) => {
      const ctA = a.givenCt !== undefined ? a.givenCt : (a.arrivalTime + a.burstTime);
      const ctB = b.givenCt !== undefined ? b.givenCt : (b.arrivalTime + b.burstTime);
      return ctA - ctB;
    });

    let currentTime = 0;
    const timeline = [];
    const processResults = [];

    sorted.forEach(p => {
      const ct = p.givenCt !== undefined ? p.givenCt : (p.arrivalTime + p.burstTime);
      const tat = Math.max(0, ct - p.arrivalTime);
      const wt = Math.max(0, tat - p.burstTime);
      const start = Math.max(p.arrivalTime, ct - p.burstTime);
      const rt = Math.max(0, start - p.arrivalTime);

      if (currentTime < start) {
        timeline.push({
          pid: 'IDLE',
          start: currentTime,
          end: start,
          isIdle: true
        });
      }

      timeline.push({
        pid: p.pid,
        start,
        end: ct,
        isIdle: false
      });

      currentTime = ct;

      processResults.push({
        pid: p.pid,
        arrivalTime: p.arrivalTime,
        burstTime: p.burstTime,
        priority: p.priority,
        completionTime: ct,
        turnaroundTime: tat,
        waitingTime: wt,
        responseTime: rt
      });
    });

    const n = processResults.length;
    const totalWaitingTime = processResults.reduce((s, p) => s + p.waitingTime, 0);
    const totalTurnaroundTime = processResults.reduce((s, p) => s + p.turnaroundTime, 0);
    const totalResponseTime = processResults.reduce((s, p) => s + p.responseTime, 0);
    const totalExecutionTime = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
    const busyTime = timeline.reduce((s, slice) => s + (slice.isIdle ? 0 : (slice.end - slice.start)), 0);
    const cpuUtil = totalExecutionTime > 0 ? (busyTime / totalExecutionTime) * 100 : 0;
    const throughput = totalExecutionTime > 0 ? (n / totalExecutionTime) : 0;

    return {
      timeline,
      processResults,
      metrics: {
        avgWaitingTime: Number((totalWaitingTime / n).toFixed(2)),
        avgTurnaroundTime: Number((totalTurnaroundTime / n).toFixed(2)),
        avgResponseTime: Number((totalResponseTime / n).toFixed(2)),
        totalExecutionTime,
        cpuUtilization: Number(cpuUtil.toFixed(2)),
        throughput: Number(throughput.toFixed(4))
      }
    };
  }

  renderSimulationMonitorInitial() {
    this.dom.simClockVal.textContent = '0 ms';
    this.dom.cpuProcName.textContent = 'IDLE';
    this.dom.cpuProcName.className = 'cpu-proc-name idle';
    this.dom.cpuSubtext.textContent = this.processes.length === 0 ? 'No processes in system' : 'CPU is waiting for simulation start';
    this.dom.cpuCoreCard.classList.remove('running');

    this.dom.readyQueueChips.innerHTML = '<span class="queue-empty-text">Queue is empty</span>';
    this.dom.completedChips.innerHTML = '<span class="queue-empty-text">None completed</span>';
  }

  handleSimulationTick(state) {
    this.dom.simClockVal.textContent = `${state.currentTime} ms`;

    // Sync Gantt Playhead
    const isPlayingOrPaused = this.simulationEngine && (this.simulationEngine.state === 'RUNNING' || this.simulationEngine.state === 'PAUSED' || this.simulationEngine.state === 'FINISHED');
    updateGanttPlayhead(this.dom.ganttContainer, state.currentTime, isPlayingOrPaused);

    // CPU Active Card
    if (state.isContextSwitch) {
      this.dom.cpuProcName.textContent = 'CS';
      this.dom.cpuProcName.className = 'cpu-proc-name idle';
      this.dom.cpuSubtext.textContent = `Context Switch Overhead (${state.runningSlice?.start}ms → ${state.runningSlice?.end}ms)`;
      this.dom.cpuCoreCard.classList.remove('running');
    } else if (state.isIdle || !state.activePid) {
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
          <span style="font-size:0.7rem; color:var(--text-dim);">(Rem:${p.remainingBurst}/${p.burstTime})</span>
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
    const isPriority = (this.selectedAlgorithm === 'PRIORITY' || this.selectedAlgorithm === 'PRIORITY_PREEMPTIVE' || this.selectedAlgorithm === 'AI_ADAPTIVE');
    const totalCols = isPriority ? 8 : 7;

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

    if (this.processes.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${totalCols}" style="text-align:center; color: var(--text-dim); padding: 1.75rem;">No processes in system. Enter processes in the table above.</td></tr>`;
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
        <td class="perf-col-priority" style="display: ${isPriority ? '' : 'none'}; font-weight: 600;">${p.priority}</td>
        <td style="font-weight: 600; color: var(--accent-cyan);">${p.completionTime}</td>
        <td style="font-weight: 600;">${p.turnaroundTime}</td>
        <td style="font-weight: 600; color: ${p.waitingTime === 0 ? 'var(--accent-emerald)' : 'inherit'};">${p.waitingTime}</td>
        <td style="font-weight: 600;">${p.responseTime}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  renderComparisonSection() {
    const opts = this.getAlgorithmOptions();
    const benchmark = {
      FCFS: runAlgorithm('FCFS', this.processes, this.timeQuantum, opts),
      SJF: runAlgorithm('SJF', this.processes, this.timeQuantum, opts),
      SRTF: runAlgorithm('SRTF', this.processes, this.timeQuantum, opts),
      PRIORITY: runAlgorithm('PRIORITY', this.processes, this.timeQuantum, opts),
      PRIORITY_PREEMPTIVE: runAlgorithm('PRIORITY_PREEMPTIVE', this.processes, this.timeQuantum, opts),
      RR: runAlgorithm('RR', this.processes, this.timeQuantum, opts),
      AI_ADAPTIVE: runAlgorithm('AI_ADAPTIVE', this.processes, this.timeQuantum, opts)
    };

    const tbody = this.dom.comparisonTableBody;
    tbody.innerHTML = '';

    const algos = [
      { key: 'FCFS', label: 'First-Come First-Served' },
      { key: 'SJF', label: 'Shortest Job First (Non-Preemptive)' },
      { key: 'SRTF', label: 'Shortest Remaining Time First (SRTF)' },
      { key: 'PRIORITY', label: 'Priority Scheduling (Non-Preemptive)' },
      { key: 'PRIORITY_PREEMPTIVE', label: `Priority Scheduling (Preemptive${this.enableAging ? ' + Aging' : ''})` },
      { key: 'RR', label: `Round Robin (Quantum = ${this.timeQuantum})` },
      { key: 'AI_ADAPTIVE', label: 'AI Adaptive Scheduler' }
    ];

    if (this.processes.length === 0) {
      algos.forEach(a => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-weight: 600; color: #fff;">${a.label}</td>
          <td>0 ms</td>
          <td>0 ms</td>
          <td>0 ms</td>
          <td>0 ms</td>
          <td>0%</td>
        `;
        tbody.appendChild(tr);
      });
      renderComparisonChart(this.dom.comparisonChartCanvas, benchmark);
      return;
    }

    const minWT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgWaitingTime));
    const minTAT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgTurnaroundTime));
    const minRT = Math.min(...algos.map(a => benchmark[a.key].metrics.avgResponseTime));

    algos.forEach(a => {
      const m = benchmark[a.key].metrics;
      const isBestWT = (m.avgWaitingTime === minWT);
      const isBestTAT = (m.avgTurnaroundTime === minTAT);
      const isBestRT = (m.avgResponseTime === minRT);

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

    renderComparisonChart(this.dom.comparisonChartCanvas, benchmark);
  }

  renderAIRecommendation() {
    const rec = generateRecommendation(this.processes, this.timeQuantum, this.getAlgorithmOptions());
    this.currentRecommendation = rec;

    this.dom.aiAlgoName.textContent = rec.recommendedAlgorithm;
    this.dom.aiConfidenceText.textContent = `${rec.confidence}% Confidence`;
    this.dom.aiConfidenceTrack.style.width = `${rec.confidence}%`;
    this.dom.aiSummaryText.textContent = rec.summary;
    const verdictSubtext = document.getElementById('aiVerdictSubtext');
    if (verdictSubtext) {
      verdictSubtext.textContent = this.processes.length === 0
        ? 'Awaiting input processes to calculate metrics and algorithm recommendation.'
        : rec.title;
    }

    // ML Softmax Probabilities
    if (this.dom.mlProbGrid) {
      this.dom.mlProbGrid.innerHTML = '';
      if (rec.mlPrediction && rec.mlPrediction.ranked) {
        rec.mlPrediction.ranked.forEach((item, idx) => {
          const chip = document.createElement('div');
          chip.className = `ml-prob-chip ${idx === 0 ? 'top' : ''}`;
          chip.textContent = `${item.algorithm}: ${item.probability}%`;
          this.dom.mlProbGrid.appendChild(chip);
        });
      } else {
        this.dom.mlProbGrid.innerHTML = '<span style="font-size:0.78rem; color:var(--text-dim);">Add processes to view ML model class probabilities.</span>';
      }
    }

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

  exportCsv() {
    if (!this.processes || this.processes.length === 0) {
      this.showToast('Add processes before exporting a report.', 'info');
      return;
    }
    const res = this.currentScheduleResult;
    const rows = [
      ['Algorithm', this.selectedAlgorithm, 'Time Quantum', this.timeQuantum, 'Context Switch (ms)', this.contextSwitchOverhead],
      [],
      ['PID', 'Arrival Time', 'Burst Time', 'Priority', 'Completion Time', 'Turnaround Time', 'Waiting Time', 'Response Time']
    ];
    res.processResults.forEach(p => {
      rows.push([p.pid, p.arrivalTime, p.burstTime, p.priority, p.completionTime, p.turnaroundTime, p.waitingTime, p.responseTime]);
    });
    rows.push([]);
    rows.push(['Avg Waiting Time', res.metrics.avgWaitingTime]);
    rows.push(['Avg Turnaround Time', res.metrics.avgTurnaroundTime]);
    rows.push(['Avg Response Time', res.metrics.avgResponseTime]);
    rows.push(['CPU Utilization (%)', res.metrics.cpuUtilization]);
    rows.push(['Throughput (proc/ms)', res.metrics.throughput]);
    rows.push(['Context Switches', res.metrics.contextSwitches]);

    const csvContent = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cpu_schedule_${this.selectedAlgorithm.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('Exported CSV report.', 'success');
  }

  initChatbot() {
    this.chatbot = new SimulatorChatbot(() => ({
      processes: this.processes,
      selectedAlgorithm: this.selectedAlgorithm,
      timeQuantum: this.timeQuantum,
      contextSwitchOverhead: this.contextSwitchOverhead,
      scheduleResult: this.currentScheduleResult,
      recommendation: this.currentRecommendation
    }));
    this.chatbot.init();
  }

  initNavScrollSpy() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = Array.from(navLinks)
      .map(link => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      });
    });

    if ('IntersectionObserver' in window && sections.length > 0) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id));
          }
        });
      }, { rootMargin: '-25% 0px -65% 0px' });
      sections.forEach(sec => observer.observe(sec));
    }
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
