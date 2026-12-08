# AI-Based CPU Scheduling Simulator

An interactive, high-performance **AI-Powered CPU Scheduling Simulator and Operating System Telemetry Dashboard** designed to visualize, evaluate, and benchmark CPU scheduling algorithms.

Built with **vanilla HTML5, CSS3, and modern ES6+ JavaScript**, this application runs natively in any modern web browser without requiring heavy frameworks or external backend dependencies.

---

## 🚀 Key Features

- **Dynamic Gantt Chart Visualization:**
  - Real-time animated execution blocks displaying Process IDs, start times, and completion timestamps.
  - Distinct color palette for each process and dedicated striped visual indicators for CPU idle periods.
  - Interactive hover tooltips and dynamic timeline scale markers.

- **Step-by-Step Playback Simulation Engine:**
  - **Controls:** Play, Pause, Resume, Reset, and Speed Slider (0.5x, 1x, 2x, 4x).
  - **Live CPU Core Telemetry:** Active process status indicator with animated pulsing heartbeat.
  - **Ready Queue & Completed List:** Real-time visibility into arrived, queued, executing, and completed processes.
  - Clock tick monitor following the exact mathematical timeline.

- **Explainable ML & AI Scheduling Engine:**
  - **ML Softmax Classifier:** Evaluates 7 normalized workload features (process count, burst CV, convoy ratio, arrival spread, priority spread, interactivity) and outputs class probabilities across all algorithms.
  - **Exponential Averaging Burst Predictor:** Estimates future CPU bursts using $\tau_{n+1} = \alpha t_n + (1 - \alpha)\tau_n$.
  - **AI Adaptive Scheduler:** A runnable dynamic scheduler balancing remaining burst, priority, waiting-time aging, and an adaptive time quantum.

- **Interactive OS & Simulator Assistant Chatbot:**
  - Built-in floating tutor (`Ask AI Tutor`) that guides users on how to operate the simulator and answers OS algorithm/formula doubts using live workload context.

- **Multi-Algorithm Comparative Benchmark & Export:**
  - Head-to-head comparison of all 7 algorithms with optional **Context Switch Overhead** and **Aging**.
  - Visual comparison graphs powered by **Chart.js**, plus **CSV Export** and **Print / PDF Report**.

- **Interactive Process Management:**
  - Add, edit, delete, and clear processes.
  - Preloaded benchmark presets: *Standard Balanced Mix*, *Convoy Effect Demo*, *Priority Heavy*, and *Time-Sharing Interactive*.
  - Strict client-side validation for burst times, arrival times, priority integers, and duplicate process IDs.
  - State persistence using **LocalStorage**.

---

## ⚙️ Implemented Algorithms

| Algorithm | Type | Description | Tie-Breaker |
|---|---|---|---|
| **First-Come, First-Served (FCFS)** | Non-Preemptive | Processes are executed strictly in order of arrival time. | Process ID |
| **Shortest Job First (SJF)** | Non-Preemptive | Chooses the arrived process with the smallest CPU burst time. | Arrival Time, then PID |
| **Shortest Remaining Time First (SRTF)** | Preemptive | Preempts the running process if a newly arrived process has a smaller remaining burst time. | Arrival Time, then PID |
| **Priority Scheduling** | Non-Preemptive | Allocates the CPU to the process with the highest priority (lower numerical value = higher priority). | Arrival Time, then PID |
| **Priority Scheduling (Preemptive)** | Preemptive | Immediately preempts when a higher-priority process arrives; supports optional **Aging** to prevent starvation. | Arrival Time, then PID |
| **Round Robin (RR)** | Preemptive | Allocates CPU for a fixed Time Quantum ($q$). Unfinished processes return to the ready queue. | Queue Arrival Order |
| **AI Adaptive Scheduler** | Preemptive / Dynamic | Dynamically scores ready processes using remaining burst, priority, waiting-time aging, and an adaptive quantum. | Arrival Time, then PID |

---

## 📐 Formulas & Performance Metrics

| Metric | Formula | Description |
|---|---|---|
| **Turnaround Time (TAT)** | $\text{TAT} = \text{CT} - \text{AT}$ | Total time from process arrival to final completion. |
| **Waiting Time (WT)** | $\text{WT} = \text{TAT} - \text{BT}$ | Total time spent waiting in the ready queue. |
| **Response Time (RT)** | $\text{RT} = \text{First CPU Start Time} - \text{AT}$ | Latency between arrival and first CPU execution slice. |
| **CPU Utilization** | $\left(\frac{\text{Total Busy Time}}{\text{Total Makespan}}\right) \times 100\%$ | Proportion of time the CPU is actively executing tasks. |
| **Throughput** | $\frac{\text{Number of Completed Processes}}{\text{Total Execution Time}}$ | Rate of completed processes per unit time. |

---

## 📂 Project Architecture

```
AI-Based-CPU-Scheduling-Simulator/
├── index.html            # Semantic application markup & section hierarchy
├── css/
│   └── style.css         # Modern OS dark theme, glassmorphism, responsive grid
├── js/
│   ├── algorithms.js     # Scheduling engines (FCFS, SJF, SRTF, Priority NP/P, RR, AI Adaptive)
│   ├── aiRecommender.js  # ML Softmax classifier, Exponential Averaging & explainable advisory
│   ├── chatbot.js        # Interactive OS & simulator assistant chatbot
│   ├── simulation.js     # Step-by-step playback engine & CPU core state tracker
│   ├── gantt.js          # Dynamic Gantt chart, CS blocks & live playhead sync
│   ├── charts.js         # Chart.js multi-algorithm benchmark graph
│   └── app.js            # Main application controller, validation, export & LocalStorage
└── README.md             # Project documentation
```

---

## 💻 How to Run the Simulator

Because this project uses ES6 JavaScript Modules (`<script type="module">`), browsers require a local HTTP server (opening `index.html` directly via `file://` is blocked by browser CORS policy).

### Using a Local HTTP Server (Required for ES Modules)
You can use **VS Code Live Server** (right-click `index.html` → *Open with Live Server*), Python, or Node.js:

```bash
# Using Node.js (npx serve or http-server)
npx serve .

# Or using Python 3
python -m http.server 8000
```
Then open your browser and navigate to: `http://localhost:8000` (or the port shown by your server).

---

## 🛡️ License

This project is licensed under the [MIT License](LICENSE). Educational platform created for operating systems learning and research.
