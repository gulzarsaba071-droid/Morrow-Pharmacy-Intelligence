/* ==========================================================
   charts.js — small dependency-free SVG line chart that matches
   the Figma charts (soft grid, white-filled points, round line).
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Charts = (function () {
  const NS = 'http://www.w3.org/2000/svg';

  /**
   * Draw a line chart into `container`.
   * opts: { labels[], values[], tone: 'sage'|'blue', format(v), width, height }
   */
  function line(container, opts) {
    const W = opts.width || 640, H = opts.height || 250;
    const pad = { l: 16, r: 16, t: 14, b: 34 };
    const values = opts.values;
    const min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    const span = max - min || 1;
    const lo = min - span * 0.25, hi = max + span * 0.25;
    const x = function (i) { return pad.l + (values.length === 1 ? (W - pad.l - pad.r) / 2 : i * (W - pad.l - pad.r) / (values.length - 1)); };
    const y = function (v) { return pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b); };

    let svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (opts.label || 'Line chart') + '">';
    for (let g = 0; g < 4; g++) {
      const gy = pad.t + g * (H - pad.t - pad.b) / 3;
      svg += '<line class="grid-line" x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + gy + '" y2="' + gy + '"/>';
    }
    const path = values.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
    svg += '<path class="series series-' + opts.tone + ' draw" d="' + path + '"/>';
    values.forEach(function (v, i) {
      svg += '<circle class="point point-' + opts.tone + '" r="4" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" data-i="' + i + '"/>';
    });
    opts.labels.forEach(function (l, i) {
      svg += '<text class="axis-label" text-anchor="middle" x="' + x(i).toFixed(1) + '" y="' + (H - 10) + '">' + l + '</text>';
    });
    svg += '</svg>';

    container.innerHTML = '<div class="chart-wrap">' + svg + '<div class="chart-tip"></div></div>';
    const wrap = container.querySelector('.chart-wrap');
    const tip = wrap.querySelector('.chart-tip');
    const fmt = opts.format || function (v) { return String(Math.round(v)); };

    wrap.querySelectorAll('.point').forEach(function (pt) {
      pt.addEventListener('mouseenter', function () {
        const i = Number(pt.dataset.i);
        const box = wrap.getBoundingClientRect(), p = pt.getBoundingClientRect();
        tip.textContent = opts.labels[i] + ' · ' + fmt(values[i]);
        tip.style.left = (p.left - box.left + p.width / 2) + 'px';
        tip.style.top = (p.top - box.top) + 'px';
        tip.classList.add('show');
      });
      pt.addEventListener('mouseleave', function () { tip.classList.remove('show'); });
    });
  }

  return { line: line };
})();
