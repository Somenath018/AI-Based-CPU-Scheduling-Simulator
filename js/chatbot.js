/**
 * CPU Scheduling Simulator - Intent-Based OS & Simulator Assistant Chatbot
 *
 * Modes:
 * 1. DEFAULT MODE: Short, direct, 1-4 bullet points, simple English.
 * 2. EXPLANATION MODE: Detailed step-by-step explanation + small example when explicitly requested.
 * 3. COMPARISON MODE: Simple comparison table (e.g., SJF vs SRTF).
 * 4. NUMERICAL MODE: Exact verified calculations using algorithms.js.
 *
 * Maintains conversation context for follow-up questions.
 */

import { runAlgorithm } from './algorithms.js';

const TOPIC_DATA = {
  FCFS: {
    name: 'FCFS (First-Come, First-Served)',
    short: [
      '**FCFS** runs processes in the exact order they arrive (**Arrival Time**).',
      '• Type: **Non-Preemptive** (once started, a process finishes before the next runs).',
      '• Tie-breaker in simulator: **Process ID (PID)**.'
    ],
    example: [
      '**How FCFS works:**',
      '1. Sort processes by Arrival Time (AT).',
      '2. Run each process completely before starting the next.',
      '**Small Example:** `P1 (AT=0, BT=5)`, `P2 (AT=1, BT=2)`',
      '• `P1` runs `0 → 5` (CT=5, WT=0).',
      '• `P2` runs `5 → 7` (CT=7, WT=5-1=4).',
      '• Avg WT = `(0 + 4) / 2 = 2 ms`.',
      '**Limitation:** A long first process delays short ones (**Convoy Effect**).'
    ]
  },
  SJF: {
    name: 'SJF (Shortest Job First)',
    short: [
      '**SJF** picks the arrived process with the **smallest Burst Time (BT)**.',
      '• Type: **Non-Preemptive**.',
      '• Gives the lowest Avg Waiting Time among non-preemptive algorithms.'
    ],
    example: [
      '**How SJF works:**',
      '1. Look at all processes that have arrived (`AT <= currentTime`).',
      '2. Pick the one with the smallest Burst Time and run it to completion.',
      '**Small Example:** `P1 (AT=0, BT=6)`, `P2 (AT=0, BT=2)`',
      '• Both arrive at `0`. `P2` has smaller BT (`2 < 6`), so `P2` runs `0 → 2` (WT=0).',
      '• `P1` runs `2 → 8` (WT=2).',
      '• Avg WT = `(0 + 2) / 2 = 1 ms`.',
      '**Limitation:** Long jobs can **starve** if short jobs keep arriving.'
    ]
  },
  SRTF: {
    name: 'SRTF (Shortest Remaining Time First)',
    short: [
      '**SRTF** is the **preemptive** version of SJF.',
      '• Always runs the arrived process with the **smallest remaining burst time**.',
      '• Preempts the current process if a shorter one arrives.'
    ],
    example: [
      '**How SRTF works:**',
      '1. At every millisecond, check all arrived processes.',
      '2. Run the one with the smallest **remaining** burst time.',
      '**Small Example:** `P1 (AT=0, BT=6)`, `P2 (AT=1, BT=2)`',
      '• `0 → 1`: `P1` runs for 1 ms (remaining = 5).',
      '• At `t=1`, `P2` arrives (BT=2 < 5), so `P2` **preempts** `P1` and runs `1 → 3` (WT=0).',
      '• `3 → 8`: `P1` finishes (WT=2).',
      '• Avg WT = `(0 + 2) / 2 = 1 ms`.'
    ]
  },
  PRIORITY: {
    name: 'Priority Scheduling (Non-Preemptive)',
    short: [
      '**Priority (Non-Preemptive)** runs the arrived process with the **highest priority**.',
      '• Simulator rule: **Lower number = Higher priority** (e.g., `1` beats `5`).',
      '• Runs to completion without interruption.'
    ],
    example: [
      '**How Priority (Non-Preemptive) works:**',
      '1. Among arrived processes, pick the lowest Priority number.',
      '2. Run it until it finishes.',
      '**Small Example:** `P1 (AT=0, BT=4, Prio=3)`, `P2 (AT=0, BT=2, Prio=1)`',
      '• `P2` has higher priority (`1 < 3`), so `P2` runs `0 → 2` (WT=0).',
      '• `P1` runs `2 → 6` (WT=2).',
      '**Limitation:** Low-priority processes may suffer **starvation**.'
    ]
  },
  PRIORITY_PREEMPTIVE: {
    name: 'Priority Scheduling (Preemptive)',
    short: [
      '**Priority (Preemptive)** immediately switches to a newly arrived process if it has a **higher priority** (lower number).',
      '• Supports **Enable Aging** in this simulator to prevent starvation.'
    ],
    example: [
      '**How Priority (Preemptive) works:**',
      '1. Run the highest-priority arrived process.',
      '2. If a higher-priority process arrives, **preempt** immediately.',
      '**Small Example:** `P1 (AT=0, BT=4, Prio=3)`, `P2 (AT=1, BT=2, Prio=1)`',
      '• `0 → 1`: `P1` runs (rem=3).',
      '• `1 → 3`: `P2` preempts `P1` (`1 < 3`) and finishes.',
      '• `3 → 6`: `P1` finishes.',
      '**Aging:** Every 5 ms of waiting improves a process\'s effective priority by 1.'
    ]
  },
  RR: {
    name: 'Round Robin (RR)',
    short: [
      '**Round Robin** gives each ready process a fixed **Time Quantum (`q`)** in circular order.',
      '• Type: **Preemptive** and **starvation-free**.',
      '• Best for interactive / time-sharing systems.'
    ],
    example: [
      '**How Round Robin works (with `q = 2`):**',
      '1. Pick the first process from the Ready Queue.',
      '2. Run it for at most `q` ms. New arrivals enter the queue **before** the unfinished process is re-added.',
      '**Small Example:** `P1 (AT=0, BT=3)`, `P2 (AT=0, BT=2)`, `q = 2`',
      '• `0 → 2`: `P1` runs 2 ms (rem=1, re-queued).',
      '• `2 → 4`: `P2` runs 2 ms (finishes, CT=4, WT=2).',
      '• `4 → 5`: `P1` runs remaining 1 ms (finishes, CT=5, WT=2).'
    ]
  },
  AI_ADAPTIVE: {
    name: 'AI Adaptive Scheduler',
    short: [
      '**AI Adaptive** is this simulator\'s custom dynamic scheduler.',
      '• Balances **remaining burst**, **priority**, and **waiting-time aging**.',
      '• Uses a **dynamic time quantum** (80th percentile of ready bursts, clamped 1–6 ms).'
    ],
    example: [
      '**How AI Adaptive works in this simulator:**',
      '1. Scores each ready process using remaining burst (weight `0.55`), priority (`0.25`), and waiting time (`-0.35`).',
      '2. Picks the lowest-score process so short/urgent jobs run fast while waiting jobs avoid starvation.',
      '3. Sets the time slice dynamically to the 80th percentile of ready remaining bursts (`1–6 ms`).'
    ]
  },
  CONVOY: {
    name: 'Convoy Effect',
    short: [
      '**Convoy Effect** happens in **FCFS** when one long process arrives first and blocks many short processes behind it.',
      '• Causes high Average Waiting Time.',
      '• Fix: Use **SJF** or **SRTF**.'
    ],
    example: [
      '**Convoy Effect Example:** `P1 (AT=0, BT=18)`, `P2 (AT=1, BT=2)`',
      '• In **FCFS**: `P2` waits `17 ms` behind `P1` (Avg WT = `8.5 ms`).',
      '• In **SRTF**: `P2` preempts `P1` at `t=1` (WT=0), dropping Avg WT to `1 ms`.'
    ]
  },
  AGING: {
    name: 'Aging & Starvation',
    short: [
      '**Starvation** is when a low-priority or long job waits indefinitely.',
      '**Aging** prevents starvation by gradually increasing a waiting process\'s priority over time.',
      '• Available in this simulator under **Priority (Preemptive) → Enable Aging**.'
    ],
    example: [
      '**How Aging works in this simulator:**',
      '• In **Priority (Preemptive)** with **Enable Aging** checked, every `5 ms` a ready process waits without CPU time, its effective priority number decreases by `1` (higher priority), down to `0`.'
    ]
  },
  CONTEXT_SWITCH: {
    name: 'Context Switch Overhead',
    short: [
      '**Context Switch Overhead** is the CPU time spent saving one process\'s state and loading another.',
      '• In this simulator, set **Context Switch (ms)** to insert `CS` blocks between different processes.'
    ],
    example: [
      '**How Context Switch works here:**',
      '• Whenever the CPU switches from `P1` to `P2`, a red-striped `CS` block of length `cs` ms is added.',
      '• `CS` time counts toward total makespan, **lowering CPU Utilization**.'
    ]
  },
  FORMULAS: {
    name: 'OS Scheduling Formulas',
    short: [
      '• **TAT** = `CT - AT` (Turnaround Time)',
      '• **WT** = `TAT - BT` (Waiting Time)',
      '• **RT** = `First Start - AT` (Response Time)',
      '• **CPU Util** = `(Busy Time / Total Time) × 100%` | **Throughput** = `Processes / Total Time`'
    ],
    example: [
      '**Formula Breakdown:**',
      '• **Completion Time (CT):** Time when the process finishes.',
      '• **Turnaround Time (TAT):** `CT - AT` (total time in system).',
      '• **Waiting Time (WT):** `TAT - BT` (time spent waiting in Ready Queue).',
      '• **Response Time (RT):** `First CPU Start - AT` (wait until first CPU run).'
    ]
  },
  ML: {
    name: 'ML Recommender & Burst Prediction',
    short: [
      '• **ML Softmax Classifier:** Uses 7 workload features to compute probabilities for all 7 algorithms.',
      '• **Exponential Averaging:** Predicts next burst via `tau_{n+1} = 0.5 * t_n + 0.5 * tau_n`.'
    ],
    example: [
      '**How the AI Advisory works:**',
      '1. Extracts 7 features (process count, burst CV, convoy ratio, arrival spread, priority spread, interactivity).',
      '2. Runs a **Multinomial Softmax Classifier** to rank algorithms by probability.',
      '3. Runs all 7 algorithms on your workload and recommends the best verified option.'
    ]
  },
  SIMULATOR: {
    name: 'How to Use This Simulator',
    short: [
      '1. Select an **Algorithm** at the top.',
      '2. Add processes in the **Process Input Table** (or click **Load Sample Data**).',
      '3. Click **Start Simulation** to animate the CPU, Ready Queue, and Gantt chart.',
      '4. Check **Comparison** and **AI Advisory**, or click **Export CSV** / **Print Report**.'
    ],
    example: [
      '**Step-by-Step Simulator Guide:**',
      '1. **Algorithm:** Pick `FCFS`, `SJF`, `SRTF`, `Priority`, `RR` (set Time Quantum), or `AI Adaptive`. Optional: set `Context Switch (ms)`.',
      '2. **Processes:** Click `+ Add Process Row`, type in the bottom row, or choose a preset and click **Load Sample Data**. Edit `AT`/`BT`/`Priority` inline.',
      '3. **CT Given Mode:** Toggle **CT Given in Question** if your problem already provides Completion Time.',
      '4. **Run:** Click **Start Simulation** and adjust Speed (`0.5x`–`4.0x`).'
    ]
  }
};

export class SimulatorChatbot {
  constructor(getContextFn) {
    this.getContext = getContextFn || (() => ({}));
    this.isOpen = false;
    this.lastTopic = null;
    this.lastNumerical = null;
    this.dom = {};
  }

  init() {
    this.dom = {
      toggleBtn: document.getElementById('chatbotToggleBtn'),
      closeBtn: document.getElementById('chatbotCloseBtn'),
      panel: document.getElementById('chatbotPanel'),
      messages: document.getElementById('chatbotMessages'),
      input: document.getElementById('chatbotInput'),
      sendBtn: document.getElementById('chatbotSendBtn'),
      quickChips: document.querySelectorAll('.chatbot-chip')
    };

    if (!this.dom.toggleBtn || !this.dom.panel) return;

    this.dom.toggleBtn.addEventListener('click', () => this.toggle());
    if (this.dom.closeBtn) {
      this.dom.closeBtn.addEventListener('click', () => this.toggle(false));
    }

    if (this.dom.sendBtn) {
      this.dom.sendBtn.addEventListener('click', () => this.handleSend());
    }

    if (this.dom.input) {
      this.dom.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleSend();
        }
      });
    }

    this.dom.quickChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt || chip.textContent;
        this.ask(prompt);
      });
    });

    this.addBotMessage(
      "Hi! I'm your **OS Scheduling Assistant**. Ask me short questions about algorithms, formulas, numerical problems, or how to use this simulator."
    );
  }

  toggle(forceState) {
    this.isOpen = forceState !== undefined ? forceState : !this.isOpen;
    this.dom.panel.classList.toggle('open', this.isOpen);
    this.dom.toggleBtn.setAttribute('aria-expanded', String(this.isOpen));
    if (this.isOpen && this.dom.input) {
      setTimeout(() => this.dom.input.focus(), 120);
    }
  }

  handleSend() {
    const text = (this.dom.input?.value || '').trim();
    if (!text) return;
    this.dom.input.value = '';
    this.ask(text);
  }

  ask(userText) {
    if (!this.isOpen) this.toggle(true);
    this.addUserMessage(userText);
    const reply = this.generateReply(userText);
    setTimeout(() => this.addBotMessage(reply), 120);
  }

  addUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'chat-msg user';
    div.textContent = text;
    this.dom.messages.appendChild(div);
    this.scrollToBottom();
  }

  addBotMessage(markdownText) {
    const div = document.createElement('div');
    div.className = 'chat-msg bot';
    div.innerHTML = this.formatSimpleMarkdown(markdownText);
    this.dom.messages.appendChild(div);
    this.scrollToBottom();
  }

  scrollToBottom() {
    if (this.dom.messages) {
      this.dom.messages.scrollTop = this.dom.messages.scrollHeight;
    }
  }

  formatSimpleMarkdown(text) {
    const lines = text.split('\n');
    const out = [];
    let inTable = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('|') && line.endsWith('|')) {
        if (/^\|[\s\-|:]+\|$/.test(line)) continue;
        const cells = line.slice(1, -1).split('|').map(c => this.formatInline(c.trim()));
        if (!inTable) {
          out.push('<table class="chat-table"><thead><tr>' + cells.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>');
          inTable = true;
        } else {
          out.push('<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>');
        }
      } else {
        if (inTable) {
          out.push('</tbody></table>');
          inTable = false;
        }
        out.push(this.formatInline(lines[i]));
      }
    }
    if (inTable) out.push('</tbody></table>');
    return out.join('<br>').replace(/<\/table><br>/g, '</table>').replace(/<br><table/g, '<table');
  }

  formatInline(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  detectTopic(q) {
    if (q.includes('srtf') || q.includes('shortest remaining')) return 'SRTF';
    if (q.includes('sjf') || q.includes('shortest job')) return 'SJF';
    if (q.includes('fcfs') || q.includes('first come') || q.includes('first-come')) return 'FCFS';
    if (q.includes('round robin') || /\brr\b/.test(q) || q.includes('quantum') || q.includes('time slice')) return 'RR';
    if (q.includes('ai adaptive') || q.includes('adaptive scheduler')) return 'AI_ADAPTIVE';
    if (q.includes('preemptive priority') || (q.includes('priority') && q.includes('preempt'))) return 'PRIORITY_PREEMPTIVE';
    if (q.includes('priority')) return 'PRIORITY';
    if (q.includes('convoy')) return 'CONVOY';
    if (/\baging\b/.test(q) || q.includes('starvation')) return 'AGING';
    if (q.includes('context switch') || q.includes('overhead')) return 'CONTEXT_SWITCH';
    if (q.includes('formula') || /\b(tat|wt|rt|ct)\b/.test(q) || q.includes('turnaround') || q.includes('waiting time') || q.includes('response time') || q.includes('utilization') || q.includes('throughput')) return 'FORMULAS';
    if (q.includes('machine learning') || /\bml\b/.test(q) || q.includes('softmax') || q.includes('exponential')) return 'ML';
    if (q.includes('how to use') || q.includes('how do i') || q.includes('simulator') || q.includes('add process') || q.includes('export') || q.includes('csv') || q.includes('print')) return 'SIMULATOR';
    return null;
  }

  isExplanationRequest(q) {
    return (
      /\bexplain\b/.test(q) ||
      q.includes('in detail') ||
      /\bhow\s+(?:does|do)\b.*\bwork\b/.test(q) ||
      q.includes('how it works') ||
      q.includes('example') ||
      q.includes('step by step') ||
      q.includes('elaborate') ||
      q.includes('detail')
    );
  }

  isComparisonRequest(q) {
    return q.includes('difference') || q.includes('compare') || /\bvs\b/.test(q) || q.includes('versus');
  }

  handleComparison(q) {
    const topics = [];
    if (q.includes('fcfs')) topics.push('FCFS');
    if (q.includes('srtf') || q.includes('shortest remaining')) topics.push('SRTF');
    if (q.includes('sjf') || q.includes('shortest job')) topics.push('SJF');
    if (q.includes('round robin') || /\brr\b/.test(q)) topics.push('RR');
    if (q.includes('preemptive priority')) topics.push('PRIORITY_PREEMPTIVE');
    else if (q.includes('priority')) topics.push('PRIORITY');
    if (q.includes('ai adaptive')) topics.push('AI_ADAPTIVE');

    if (topics.includes('SJF') && topics.includes('SRTF')) {
      this.lastTopic = 'SRTF';
      return [
        '| Feature | SJF | SRTF |',
        '|---|---|---|',
        '| Preemption | Non-Preemptive | Preemptive |',
        '| Selection | Smallest total BT | Smallest remaining BT |',
        '| Context Switches | Lower | Higher |',
        '| Avg Waiting Time | Optimal (non-preemptive) | Lowest overall |'
      ].join('\n');
    }

    if (topics.includes('FCFS') && topics.includes('SJF')) {
      this.lastTopic = 'SJF';
      return [
        '| Feature | FCFS | SJF |',
        '|---|---|---|',
        '| Order | Arrival Time | Burst Time |',
        '| Convoy Effect | Yes | No |',
        '| Starvation | No | Possible for long jobs |',
        '| Avg Waiting Time | Higher | Lower (optimal NP) |'
      ].join('\n');
    }

    if (topics.includes('FCFS') && topics.includes('RR')) {
      this.lastTopic = 'RR';
      return [
        '| Feature | FCFS | Round Robin |',
        '|---|---|---|',
        '| Preemption | Non-Preemptive | Preemptive (Quantum `q`) |',
        '| Response Time | Poor for late short jobs | Fast |',
        '| Context Switches | Minimal | Higher |'
      ].join('\n');
    }

    if (topics.includes('PRIORITY') && topics.includes('PRIORITY_PREEMPTIVE')) {
      this.lastTopic = 'PRIORITY_PREEMPTIVE';
      return [
        '| Feature | Priority (NP) | Priority (Preemptive) |',
        '|---|---|---|',
        '| Preemption | Finishes current job | Interrupts if higher priority arrives |',
        '| Aging Support | No | Yes (optional) |'
      ].join('\n');
    }

    if (q.includes('waiting') && q.includes('turnaround')) {
      this.lastTopic = 'FORMULAS';
      return [
        '| Metric | Formula | Meaning |',
        '|---|---|---|',
        '| Turnaround (TAT) | `CT - AT` | Total time from arrival to completion |',
        '| Waiting (WT) | `TAT - BT` | Time spent waiting in Ready Queue |'
      ].join('\n');
    }

    if (q.includes('waiting') && q.includes('response')) {
      this.lastTopic = 'FORMULAS';
      return [
        '| Metric | Formula | Meaning |',
        '|---|---|---|',
        '| Waiting (WT) | `TAT - BT` | Total time spent waiting in Ready Queue |',
        '| Response (RT) | `First Start - AT` | Wait until first CPU execution |'
      ].join('\n');
    }

    return null;
  }

  trySolveNumerical(rawQuery, q) {
    // Case A: Simple formula arithmetic, e.g. "CT=10, AT=2, BT=5" or "TAT if CT=10 and AT=2"
    const ctM = q.match(/\bct\s*[=:]\s*(\d+(?:\.\d+)?)/);
    const atM = q.match(/\bat\s*[=:]\s*(\d+(?:\.\d+)?)/);
    const btM = q.match(/\bbt\s*[=:]\s*(\d+(?:\.\d+)?)/);
    const tatM = q.match(/\btat\s*[=:]\s*(\d+(?:\.\d+)?)/);
    const startM = q.match(/\b(?:start|first start)\s*[=:]\s*(\d+(?:\.\d+)?)/);

    if ((ctM || tatM || startM) && !q.includes('p1')) {
      const lines = [];
      let tatVal = tatM ? Number(tatM[1]) : null;
      if (ctM && atM) {
        tatVal = Number(ctM[1]) - Number(atM[1]);
        lines.push(`• **TAT** = \`${ctM[1]} - ${atM[1]}\` = **${tatVal} ms**`);
      }
      if (tatVal !== null && btM) {
        const wtVal = tatVal - Number(btM[1]);
        lines.push(`• **WT** = \`${tatVal} - ${btM[1]}\` = **${wtVal} ms**`);
      }
      if (startM && atM) {
        const rtVal = Number(startM[1]) - Number(atM[1]);
        lines.push(`• **RT** = \`${startM[1]} - ${atM[1]}\` = **${rtVal} ms**`);
      }
      if (lines.length > 0) {
        this.lastTopic = 'FORMULAS';
        return lines.join('\n');
      }
    }

    // Case B: Process tuple format: P1(AT=0, BT=4) or P1(0,4) or P1(0,4,1)
    const tupleRegex = /p(\d+)\s*\(\s*(?:at\s*[=:]\s*)?(\d+)\s*,\s*(?:bt\s*[=:]\s*)?(\d+)(?:\s*,\s*(?:prio(?:rity)?\s*[=:]\s*)?(\d+))?\s*\)/gi;
    let processes = [];
    let match;
    while ((match = tupleRegex.exec(rawQuery)) !== null) {
      processes.push({
        pid: `P${match[1]}`,
        arrivalTime: Number(match[2]),
        burstTime: Math.max(1, Number(match[3])),
        priority: match[4] !== undefined ? Number(match[4]) : 1
      });
    }

    // Case C: Array format: AT=0,1,2 BT=4,3,2
    if (processes.length === 0) {
      const atArrM = q.match(/\bat\s*[=:]\s*([\d,\s]+)/);
      const btArrM = q.match(/\bbt\s*[=:]\s*([\d,\s]+)/);
      if (btArrM) {
        const bts = btArrM[1].trim().split(/[\s,]+/).filter(Boolean).map(Number);
        const ats = atArrM ? atArrM[1].trim().split(/[\s,]+/).filter(Boolean).map(Number) : bts.map(() => 0);
        if (bts.length > 0 && bts.every(n => !isNaN(n) && n > 0)) {
          processes = bts.map((bt, idx) => ({
            pid: `P${idx + 1}`,
            arrivalTime: !isNaN(ats[idx]) ? ats[idx] : 0,
            burstTime: bt,
            priority: 1
          }));
        }
      }
    }

    // Follow-up numerical: "now with SJF" / "try RR q=2"
    if (processes.length === 0 && this.lastNumerical && (q.includes('now') || q.includes('try') || q.includes('with'))) {
      processes = this.lastNumerical.processes;
    }

    if (processes.length === 0) return null;

    let algo = this.detectTopic(q);
    if (!['FCFS', 'SJF', 'SRTF', 'PRIORITY', 'PRIORITY_PREEMPTIVE', 'RR', 'AI_ADAPTIVE'].includes(algo)) {
      algo = this.lastNumerical?.algorithm || 'FCFS';
    }

    const qMatch = q.match(/\b(?:q|quantum)\s*[=:]?\s*(\d+)/);
    const quantum = qMatch ? Math.max(1, Number(qMatch[1])) : (this.lastNumerical?.quantum || 2);

    this.lastNumerical = { processes, algorithm: algo, quantum };
    this.lastTopic = algo;

    const res = runAlgorithm(algo, processes, quantum);
    const rows = [
      `**${algo}${algo === 'RR' ? ` (q=${quantum})` : ''} Result:**`,
      '| PID | AT | BT | CT | TAT | WT |',
      '|---|---|---|---|---|---|'
    ];
    res.processResults.forEach(p => {
      rows.push(`| ${p.pid} | ${p.arrivalTime} | ${p.burstTime} | ${p.completionTime} | ${p.turnaroundTime} | ${p.waitingTime} |`);
    });
    rows.push(`• **Avg WT:** ${res.metrics.avgWaitingTime} ms | **Avg TAT:** ${res.metrics.avgTurnaroundTime} ms | **Avg RT:** ${res.metrics.avgResponseTime} ms`);
    return rows.join('\n');
  }

  generateReply(rawQuery) {
    const q = rawQuery.toLowerCase().trim();
    const ctx = this.getContext();

    // 1. Live workload questions
    if (
      q.includes('my workload') ||
      q.includes('my data') ||
      q.includes('current') ||
      q.includes('which algorithm is best') ||
      q.includes('why recommend') ||
      q.includes('analyze my')
    ) {
      this.lastTopic = 'LIVE_WORKLOAD';
      if (!ctx.processes || ctx.processes.length === 0) {
        return 'No processes in the table yet. Add processes or click **Load Sample Data** first.';
      }
      const m = ctx.scheduleResult?.metrics;
      const rec = ctx.recommendation;
      return [
        `**Live Summary (${ctx.processes.length} processes, ${ctx.selectedAlgorithm}):**`,
        `• Avg WT: **${m?.avgWaitingTime} ms** | Avg TAT: **${m?.avgTurnaroundTime} ms** | Avg RT: **${m?.avgResponseTime} ms**`,
        `• CPU Util: **${m?.cpuUtilization}%** | Context Switches: **${m?.contextSwitches ?? 0}**`,
        `• **AI Pick:** **${rec?.recommendedAlgorithm}** (${rec?.confidence}% confidence)`
      ].join('\n');
    }

    // 2. CT Given in Question mode
    if (q.includes('ct given') || q.includes('given ct') || q.includes('completion time given')) {
      this.lastTopic = 'SIMULATOR';
      return [
        '• Turn on **CT Given in Question** in the Process Input Table header.',
        '• Enter `CT` directly in each row to auto-calculate `TAT = CT - AT` and `WT = TAT - BT`.'
      ].join('\n');
    }

    // 3. Numerical scheduling / formula calculation
    const numericalReply = this.trySolveNumerical(rawQuery, q);
    if (numericalReply) return numericalReply;

    // 4. Comparison mode
    if (this.isComparisonRequest(q)) {
      const comp = this.handleComparison(q);
      if (comp) return comp;
    }

    // 5. Topic detection (with follow-up support)
    let topic = this.detectTopic(q);
    const wantsExplanation = this.isExplanationRequest(q);

    if (!topic && this.lastTopic && (wantsExplanation || q.includes('this') || q.includes('it') || q.includes('more'))) {
      topic = this.lastTopic;
    }

    if (topic && TOPIC_DATA[topic]) {
      this.lastTopic = topic;
      const entry = TOPIC_DATA[topic];
      return wantsExplanation ? entry.example.join('\n') : entry.short.join('\n');
    }

    // 6. Simple greetings
    if (/^(hi|hello|hey)\b/.test(q)) {
      return 'Hi! Ask me about **FCFS, SJF, SRTF, Priority, Round Robin, AI Adaptive**, **formulas**, or **how to use the simulator**.';
    }

    // 7. Unknown / unsupported
    return "I don't have enough information to answer that accurately.";
  }
}
