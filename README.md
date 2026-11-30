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

- **Explainable AI Scheduling Recommendation Engine:**
  - Analyzes workload characteristics including process count, burst time variance (standard deviation, coefficient of variation), arrival distributions, and priority ranges.
  - Evaluates risk of the **Convoy Effect** and starvation.
  - Generates clear, rule-based recommendations with confidence scores, advantages, system trade-offs, and optimal Round Robin quantum calculations.
  - Decoupled modular architecture ready for machine learning model integration.

- **Multi-Algorithm Comparative Benchmark:**
  - Head-to-head performance comparison of all 4 algorithms on identical process workloads.
  - Visual comparison graphs powered by **Chart.js**.
  - Highlights best-performing algorithms for Average Waiting Time, Turnaround Time, and Response Time.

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
| **Shortest Job First (SJF)** | Non-Preemptive | Chooses the arrived process with the smallest CPU burst time. Minimizes average waiting time. | Arrival Time, then PID |
| **Priority Scheduling** | Non-Preemptive | Allocates the CPU to the process with the highest priority (lower numerical value = higher priority). | Arrival Time, then PID |
| **Round Robin (RR)** | Preemptive | Allocates CPU for a fixed Time Quantum ($q$). Unfinished processes return to the ready queue. | Queue Arrival Order |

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
│   ├── algorithms.js     # Pure scheduling mathematical engines (FCFS, SJF, Priority, RR)
│   ├── aiRecommender.js  # Heuristic workload analyzer & explainable AI advisory
│   ├── simulation.js     # Step-by-step playback engine & CPU core state tracker
│   ├── gantt.js          # Dynamic Gantt chart & scale renderer
│   ├── charts.js         # Chart.js multi-algorithm benchmark graph
│   └── app.js            # Main application controller, validation & LocalStorage
└── README.md             # Project documentation
```

---

## 💻 How to Run the Simulator

Because this project is built entirely with standard web technologies (HTML5, CSS3, ES6 JavaScript Modules):

### Option 1: Using a Local HTTP Server (Recommended for ES Modules)
You can use Python, Node, or VS Code Live Server:

```bash
# Using Node.js (npx serve or http-server)
npx serve .

# Or using Python 3
python -m http.server 8000
```
Then open your browser and navigate to: `http://localhost:8000`

### Option 2: Direct File Open
Open `index.html` in modern Chromium-based browsers (Chrome, Edge, Brave) or Firefox.

---

## 🛡️ License

This project is licensed under the [MIT License](LICENSE). Educational platform created for operating systems learning and research.
