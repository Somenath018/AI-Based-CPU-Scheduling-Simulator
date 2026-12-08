/**
 * CPU Scheduling Simulator - Dynamic Gantt Chart Renderer
 */

const PROCESS_COLORS = [
  { bg: 'rgba(59, 130, 246, 0.85)', border: '#3b82f6', text: '#ffffff' },
  { bg: 'rgba(16, 185, 129, 0.85)', border: '#10b981', text: '#ffffff' },
  { bg: 'rgba(245, 158, 11, 0.85)', border: '#f59e0b', text: '#000000' },
  { bg: 'rgba(168, 85, 247, 0.85)', border: '#a855f7', text: '#ffffff' },
  { bg: 'rgba(236, 72, 153, 0.85)', border: '#ec4899', text: '#ffffff' },
  { bg: 'rgba(6, 182, 212, 0.85)', border: '#06b6d4', text: '#000000' },
  { bg: 'rgba(239, 68, 68, 0.85)', border: '#ef4444', text: '#ffffff' },
  { bg: 'rgba(132, 204, 22, 0.85)', border: '#84cc16', text: '#000000' },
  { bg: 'rgba(249, 115, 22, 0.85)', border: '#f97316', text: '#ffffff' },
  { bg: 'rgba(99, 102, 241, 0.85)', border: '#6366f1', text: '#ffffff' }
];

const IDLE_STYLE = {
  bg: 'repeating-linear-gradient(45deg, rgba(75, 85, 99, 0.4), rgba(75, 85, 99, 0.4) 10px, rgba(55, 65, 81, 0.4) 10px, rgba(55, 65, 81, 0.4) 20px)',
  border: '#6b7280',
  text: '#9ca3af'
};

const CS_STYLE = {
  bg: 'repeating-linear-gradient(-45deg, rgba(244, 63, 94, 0.3), rgba(244, 63, 94, 0.3) 6px, rgba(15, 23, 42, 0.5) 6px, rgba(15, 23, 42, 0.5) 12px)',
  border: '#f43f5e',
  text: '#fda4af'
};

const pidColorMap = new Map();

export function getProcessColor(pid) {
  if (pid === 'IDLE') return IDLE_STYLE;
  if (pid === 'CS') return CS_STYLE;
  if (!pidColorMap.has(pid)) {
    const colorIndex = pidColorMap.size % PROCESS_COLORS.length;
    pidColorMap.set(pid, PROCESS_COLORS[colorIndex]);
  }
  return pidColorMap.get(pid);
}

export function renderGanttChart(container, timeline) {
  if (!container) return;

  container.innerHTML = '';

  if (!timeline || timeline.length === 0) {
    container.innerHTML = `
      <div class="empty-gantt-placeholder">
        <svg class="icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p>No simulation data available. Add processes and run simulation.</p>
      </div>
    `;
    return;
  }

  const totalTime = timeline[timeline.length - 1].end;
  if (totalTime <= 0) return;

  const chartWrapper = document.createElement('div');
  chartWrapper.className = 'gantt-chart-wrapper';

  const blocksContainer = document.createElement('div');
  blocksContainer.className = 'gantt-blocks-container';

  const timelineScale = document.createElement('div');
  timelineScale.className = 'gantt-timeline-scale';

  timeline.forEach((slice) => {
    const duration = slice.end - slice.start;
    const widthPercentage = (duration / totalTime) * 100;
    const color = getProcessColor(slice.pid);

    const block = document.createElement('div');
    block.className = `gantt-block ${slice.isContextSwitch ? 'cs-block' : (slice.isIdle ? 'idle-block' : 'process-block')}`;
    block.dataset.start = String(slice.start);
    block.dataset.end = String(slice.end);
    block.style.width = `${Math.max(widthPercentage, 3.5)}%`;
    block.style.flexGrow = duration;

    if (slice.isContextSwitch) {
      block.style.background = CS_STYLE.bg;
      block.style.borderColor = CS_STYLE.border;
      block.style.color = CS_STYLE.text;
    } else if (slice.isIdle) {
      block.style.background = IDLE_STYLE.bg;
      block.style.borderColor = IDLE_STYLE.border;
      block.style.color = IDLE_STYLE.text;
    } else {
      block.style.backgroundColor = color.bg;
      block.style.borderColor = color.border;
      block.style.color = color.text;
    }

    block.innerHTML = `
      <div class="gantt-block-content">
        <span class="gantt-block-pid">${slice.pid}</span>
        <span class="gantt-block-duration">${duration}ms</span>
      </div>
    `;

    const label = slice.isContextSwitch ? 'Context Switch Overhead' : slice.pid;
    block.title = `${label} [Time: ${slice.start} → ${slice.end} (Duration: ${duration}ms)]`;

    blocksContainer.appendChild(block);
  });

  timeline.forEach((slice) => {
    const duration = slice.end - slice.start;
    const marker = document.createElement('div');
    marker.className = 'gantt-scale-marker';
    marker.style.flexGrow = duration;
    marker.innerHTML = `<span class="marker-time marker-start">${slice.start}</span>`;
    timelineScale.appendChild(marker);
  });

  const endIndicator = document.createElement('div');
  endIndicator.className = 'gantt-scale-end-marker';
  endIndicator.innerHTML = `<span class="marker-time marker-end">${totalTime}</span>`;
  timelineScale.appendChild(endIndicator);

  chartWrapper.appendChild(blocksContainer);
  chartWrapper.appendChild(timelineScale);
  container.appendChild(chartWrapper);
}

/**
 * Highlights the active Gantt slice at `currentTime` during live simulation.
 */
export function updateGanttPlayhead(container, currentTime, isRunningOrPaused = true) {
  if (!container) return;
  const blocks = container.querySelectorAll('.gantt-block');
  blocks.forEach((block) => {
    const start = Number(block.dataset.start);
    const end = Number(block.dataset.end);
    block.classList.remove('active-slice', 'completed-slice');
    if (!isRunningOrPaused) return;
    if (currentTime >= start && currentTime < end) {
      block.classList.add('active-slice');
    } else if (currentTime >= end) {
      block.classList.add('completed-slice');
    }
  });
}
