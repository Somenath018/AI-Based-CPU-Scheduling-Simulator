/**
 * CPU Scheduling Simulator - Chart.js Visual Benchmarking Module
 */

let comparisonChartInstance = null;

/**
 * Initializes or updates the algorithm comparison chart.
 * @param {HTMLCanvasElement} canvasElement
 * @param {Object} benchmarkData
 */
export function renderComparisonChart(canvasElement, benchmarkData) {
  if (!canvasElement || typeof Chart === 'undefined') {
    return;
  }

  const algorithms = ['FCFS', 'SJF', 'SRTF', 'Priority (NP)', 'Priority (P)', 'Round Robin', 'AI Adaptive'];
  const keys = ['FCFS', 'SJF', 'SRTF', 'PRIORITY', 'PRIORITY_PREEMPTIVE', 'RR', 'AI_ADAPTIVE'];

  const waitingTimes = keys.map(k => benchmarkData[k]?.metrics?.avgWaitingTime || 0);
  const turnaroundTimes = keys.map(k => benchmarkData[k]?.metrics?.avgTurnaroundTime || 0);
  const responseTimes = keys.map(k => benchmarkData[k]?.metrics?.avgResponseTime || 0);

  const data = {
    labels: algorithms,
    datasets: [
      {
        label: 'Avg Waiting Time (ms)',
        data: waitingTimes,
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
        borderColor: '#3b82f6',
        borderWidth: 2,
        borderRadius: 6
      },
      {
        label: 'Avg Turnaround Time (ms)',
        data: turnaroundTimes,
        backgroundColor: 'rgba(168, 85, 247, 0.7)',
        borderColor: '#a855f7',
        borderWidth: 2,
        borderRadius: 6
      },
      {
        label: 'Avg Response Time (ms)',
        data: responseTimes,
        backgroundColor: 'rgba(16, 185, 129, 0.7)',
        borderColor: '#10b981',
        borderWidth: 2,
        borderRadius: 6
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 650,
      easing: 'easeOutQuart'
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#cbd5e1',
          font: {
            family: "'Inter', sans-serif",
            size: 13,
            weight: '500'
          },
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        borderColor: '#334155',
        borderWidth: 1,
        padding: 12,
        boxPadding: 6,
        usePointStyle: true
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(51, 65, 85, 0.35)',
          drawBorder: false
        },
        ticks: {
          color: '#94a3b8',
          font: {
            family: "'Inter', sans-serif",
            size: 11,
            weight: '600'
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(51, 65, 85, 0.35)',
          drawBorder: false
        },
        ticks: {
          color: '#94a3b8',
          font: {
            family: "'Inter', sans-serif",
            size: 12
          }
        },
        title: {
          display: true,
          text: 'Time Units (ms)',
          color: '#64748b',
          font: {
            size: 11,
            weight: 'bold'
          }
        }
      }
    }
  };

  if (comparisonChartInstance) {
    comparisonChartInstance.data = data;
    comparisonChartInstance.update();
  } else {
    comparisonChartInstance = new Chart(canvasElement, {
      type: 'bar',
      data,
      options
    });
  }
}
