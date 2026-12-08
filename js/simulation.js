/**
 * CPU Scheduling Simulator - Step-by-Step Simulation Engine
 * Follows the real mathematical timeline and updates UI states in real-time.
 */

export class SimulationEngine {
  constructor(options = {}) {
    this.timeline = [];
    this.processes = [];
    this.processResults = [];
    this.totalDuration = 0;

    this.currentTime = 0;
    this.state = 'IDLE'; // 'IDLE' | 'RUNNING' | 'PAUSED' | 'FINISHED'
    this.speed = 1.0;
    this.timer = null;
    this.tickIntervalMs = 1000;

    this.onTick = options.onTick || (() => {});
    this.onStateChange = options.onStateChange || (() => {});
    this.onFinish = options.onFinish || (() => {});
  }

  load(scheduleResult, rawProcesses) {
    this.reset();
    this.timeline = scheduleResult.timeline || [];
    this.processResults = scheduleResult.processResults || [];
    this.processes = rawProcesses || [];
    this.totalDuration = this.timeline.length > 0 ? this.timeline[this.timeline.length - 1].end : 0;
  }

  setSpeed(speedMultiplier) {
    this.speed = Math.max(0.1, Number(speedMultiplier) || 1.0);
    if (this.state === 'RUNNING') {
      this.pauseTimer();
      this.startTimer();
    }
  }

  getRunningSliceAt(t) {
    if (t >= this.totalDuration) return null;
    return this.timeline.find(slice => t >= slice.start && t < slice.end) || null;
  }

  getExecutedTimeBefore(pid, t) {
    let executed = 0;
    for (const slice of this.timeline) {
      if (slice.isIdle || slice.pid !== pid) continue;
      if (slice.end <= t) {
        executed += (slice.end - slice.start);
      } else if (slice.start < t) {
        executed += (t - slice.start);
      }
    }
    return executed;
  }

  getSimulationStateAt(t) {
    const runningSlice = this.getRunningSliceAt(t);
    const activePid = runningSlice ? runningSlice.pid : null;
    const isIdle = runningSlice ? runningSlice.isIdle : (t < this.totalDuration);
    const isContextSwitch = runningSlice ? Boolean(runningSlice.isContextSwitch) : false;

    const completed = [];
    const ready = [];
    const waitingForArrival = [];

    for (const p of this.processes) {
      const res = this.processResults.find(r => r.pid === p.pid);
      if (!res) continue;

      const executed = this.getExecutedTimeBefore(p.pid, t);
      const remainingBurst = Math.max(0, p.burstTime - executed);

      if (t >= res.completionTime) {
        completed.push({
          ...p,
          status: 'COMPLETED',
          completionTime: res.completionTime,
          remainingBurst: 0
        });
      } else if (p.arrivalTime > t) {
        waitingForArrival.push({
          ...p,
          status: 'NOT_ARRIVED',
          remainingBurst: p.burstTime
        });
      } else if (p.pid === activePid && !isIdle) {
        // Currently executing
      } else {
        ready.push({
          ...p,
          status: 'READY',
          remainingBurst
        });
      }
    }

    return {
      currentTime: t,
      totalDuration: this.totalDuration,
      activePid,
      isIdle,
      isContextSwitch,
      runningSlice,
      readyQueue: ready,
      completedList: completed,
      notArrivedList: waitingForArrival
    };
  }

  start() {
    if (this.totalDuration === 0) return;
    this.currentTime = 0;
    this.state = 'RUNNING';
    this.onStateChange(this.state);
    this.notifyTick();
    this.startTimer();
  }

  resume() {
    if (this.state !== 'PAUSED' && this.state !== 'IDLE') return;
    if (this.currentTime >= this.totalDuration) {
      this.currentTime = 0;
    }
    this.state = 'RUNNING';
    this.onStateChange(this.state);
    this.startTimer();
  }

  pause() {
    if (this.state !== 'RUNNING') return;
    this.pauseTimer();
    this.state = 'PAUSED';
    this.onStateChange(this.state);
  }

  reset() {
    this.pauseTimer();
    this.currentTime = 0;
    this.state = 'IDLE';
    this.onStateChange(this.state);
    this.notifyTick();
  }

  jumpToEnd() {
    this.pauseTimer();
    this.currentTime = this.totalDuration;
    this.state = 'FINISHED';
    this.onStateChange(this.state);
    this.notifyTick();
    this.onFinish();
  }

  startTimer() {
    this.pauseTimer();
    const interval = Math.max(50, Math.round(this.tickIntervalMs / this.speed));
    this.timer = setInterval(() => {
      this.step();
    }, interval);
  }

  pauseTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  step() {
    if (this.currentTime >= this.totalDuration) {
      this.pauseTimer();
      this.state = 'FINISHED';
      this.onStateChange(this.state);
      this.notifyTick();
      this.onFinish();
      return;
    }

    this.currentTime++;
    this.notifyTick();

    if (this.currentTime >= this.totalDuration) {
      this.pauseTimer();
      this.state = 'FINISHED';
      this.onStateChange(this.state);
      this.onFinish();
    }
  }

  notifyTick() {
    const currentState = this.getSimulationStateAt(this.currentTime);
    this.onTick(currentState);
  }
}
