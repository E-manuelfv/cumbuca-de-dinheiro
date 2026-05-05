export function renderCharts(ctx, data) {
  new Chart(ctx, {
    type: 'line',
    data,
    options: {
      responsive: true
    }
  });
}