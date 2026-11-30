/**
 * CPU Scheduling Simulator - Dynamic Gantt Chart Renderer
 */

// Distinct high-contrast modern palette for process visualization
const PROCESS_COLORS = [
  { bg: 'rgba(59, 130, 246, 0.85)', border: '#3b82f6', text: '#ffffff' }, // Blue
  { bg: 'rgba(16, 185, 129, 0.85)', border: '#10b981', text: '#ffffff' }, // Emerald
  { bg: 'rgba(245, 158, 11, 0.85)', border: '#f59e0b', text: '#000000' }, // Amber
  { bg: 'rgba(168, 85, 247, 0.85)', border: '#a855f7', text: '#ffffff' }, // Purple
  { bg: 'rgba(236, 72, 153, 0.85)', border: '#ec4899', text: '#ffffff' }, // Pink
  { bg: 'rgba(6, 182, 212, 0.85)', border: '#06b6d4', text: '#000000' }, // Cyan
  { bg: 'rgba(239, 68, 68, 0.85)', border: '#ef4444', text: '#ffffff' }, // Red
  { bg: 'rgba(132, 204, 22, 0.85)', border: '#84cc16', text: '#000000' }, // Lime
  { bg: 'rgba(249, 115, 22, 0.85)', border: '#f97316', text: '#ffffff' }, // Orange
  { bg: 'rgba(99, 102, 241, 0.85)', border: '#6366f1', text: '#ffffff' }  // Indigo
];

const IDLE_STYLE = {
  bg: 'repeating-linear-gradient(45deg, rgba(75, 85, 99, 0.4), rgba(75, 85, 99, 0.4) 10px, rgba(55, 65, 81, 0.4) 10px, rgba(55, 65, 81, 0.4) 20px)',
  border: '#6b7280',
  text: '#9ca3af'
};

const pidColorMap = new Map();

/**
 * Gets or assigns a persistent distinct color for a Process ID.
 * @param {string} pid 
 * @returns {Object}
 */
export function getProcessColor(pid) {
  if (pid === 'IDLE') {
    return IDLE_STYLE;
  }
  if (!pidColorMap.has(pid)) {
    const colorIndex = pidColorMap.size % PROCESS_COLORS.length;
    pidColorMap.set(pid, PROCESS_COLORS[colorIndex]);
  }
  return pidColorMap.get(pid);
}

/**
 * Renders the full Gantt chart into the specified container element.
 * @param {HTMLElement} container 
 * @param {Array} timeline 
 */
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

  // Chart Wrapper
  const chartWrapper = document.createElement('div');
  chartWrapper.className = 'gantt-chart-wrapper';

  // Blocks Row
  const blocksContainer = document.createElement('div');
  blocksContainer.className = 'gantt-blocks-container';

  // Timeline Scale Row
  const timelineScale = document.createElement('div');
  timelineScale.className = 'gantt-timeline-scale';

  // Generate blocks
  timeline.forEach((slice, index) => {
    const duration = slice.end - slice.start;
    const widthPercentage = (duration / totalTime) * 100;
    const color = getProcessColor(slice.pid);

    const block = document.createElement('div');
    block.className = `gantt-block ${slice.isIdle ? 'idle-block' : 'process-block'}`;
    block.style.width = `${Math.max(widthPercentage, 3.5)}%`; // Ensure min width for readability
    block.style.flexGrow = duration;

    if (slice.isIdle) {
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

    // Tooltip
    block.title = `${slice.pid} [Time: ${slice.start} → ${slice.end} (Duration: ${duration}ms)]`;

    blocksContainer.appendChild(block);
  });

  // Generate timeline markers (Start timestamps + Final end timestamp)
  timeline.forEach((slice, index) => {
    const duration = slice.end - slice.start;
    const marker = document.createElement('div');
    marker.className = 'gantt-scale-marker';
    marker.style.flexGrow = duration;
    marker.innerHTML = `<span class="marker-time marker-start">${slice.start}</span>`;
    timelineScale.appendChild(marker);
  });

  // Final end marker indicator
  const endIndicator = document.createElement('div');
  endIndicator.className = 'gantt-scale-end-marker';
  endIndicator.innerHTML = `<span class="marker-time marker-end">${totalTime}</span>`;
  timelineScale.appendChild(endIndicator);

  chartWrapper.appendChild(blocksContainer);
  chartWrapper.appendChild(timelineScale);
  container.appendChild(chartWrapper);
}
