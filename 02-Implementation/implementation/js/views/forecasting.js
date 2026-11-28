/* views/forecasting.js — demand forecasting page */
(function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, F = Morrow.Forecast, esc = U.escapeHTML;

  Morrow.Views.forecasting = {
    title: 'Demand forecasting',
    sub: 'Review projected medicine demand and the factors behind each stock recommendation.',
    render: function (body) {
      const state = { horizon: 7, medId: null };

      body.innerHTML = '<div id="fc-kpis"></div>' +
        '<section class="grid grid-main">' +
          '<article class="card"><h2 class="card-title" id="fc-title"></h2><p class="card-sub">Forecast from a 7-day moving average plus 14-day trend · select a row below to change the medicine</p><div id="fc-chart"></div></article>' +
          '<article class="card"><h2 class="card-title">Planning window</h2><p class="card-sub">Select forecast period</p>' +
            '<div class="chip-group grid-gap-top"><button class="chip" data-h="7">7 days</button><button class="chip" data-h="30">30 days</button></div>' +
            '<div id="fc-side"></div></article>' +
        '</section>' +
        '<section class="card grid-gap-top"><h2 class="card-title">Recommendation review</h2><p class="card-sub">The system explains why an item is flagged. Final purchasing decisions remain with authorized staff.</p>' +
          '<div class="table-wrap grid-gap-top"><table class="table"><thead><tr><th>Medicine</th><th>Forecast demand</th><th>Saleable stock</th><th>Lead time</th><th>Suggested action</th><th>Reason</th></tr></thead><tbody id="fc-rows"></tbody></table></div></section>' +
        '<p class="footnote">FORECASTS ARE ESTIMATES FROM RECORDED SALES · NOT LIVE PHARMACY RECORDS</p>';

      function draw() {
        const recs = F.all(state.horizon);
        if (!state.medId || !recs.some(function (r) { return r.med.id === state.medId; })) state.medId = recs[0] && recs[0].med.id;
        const sel = F.recommend(state.medId, state.horizon);
        const ready = F.readiness();

        body.querySelector('#fc-kpis').innerHTML = UI.kpiGrid([
          { label: 'Forecast horizon', value: '7 / 30 days', foot: 'Choose the planning window', tone: 'sage' },
          { label: 'Shortage risks', value: (function (n) { return n + (n === 1 ? ' medicine' : ' medicines'); })(recs.filter(function (r) { return r.shortage; }).length), foot: 'Based on stock cover & lead time', tone: 'terracotta' },
          { label: 'Potential reorder', value: recs.filter(function (r) { return r.action === 'Review reorder'; }).length + ' items', foot: 'Recommendations need approval', tone: 'gold' },
          { label: 'Data readiness', value: ready.ready / ready.total >= 0.75 ? 'Good' : 'Limited', foot: ready.ready + ' medicines have enough history', tone: 'blue' }
        ]);

        body.querySelector('#fc-title').textContent = 'Projected demand · ' + I.medLabel(sel.med);
        body.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.h) === state.horizon); });

        const steps = state.horizon === 7 ? 7 : 24;
        const series = F.cumulative(state.medId, steps), pts = [], labels = [];
        const stepSize = state.horizon === 7 ? 1 : 3;
        for (let d = 0; d <= steps; d += stepSize) { pts.push(series[d]); labels.push(d === 0 ? 'Now' : d + 'd'); }
        Morrow.Charts.line(body.querySelector('#fc-chart'), { labels: labels, values: pts, tone: 'blue', format: function (v) { return Math.round(v) + ' units'; }, label: 'Projected cumulative demand' });

        body.querySelector('#fc-side').innerHTML =
          '<div class="stat-row"><div class="k">Expected demand</div><div class="v">' + U.num(sel.demand) + ' units</div></div>' +
          '<div class="stat-row"><div class="k">Available saleable stock</div><div class="v">' + U.num(sel.stock) + ' units</div></div>' +
          '<div class="stat-row"><div class="k">Supplier lead time</div><div class="v">' + sel.lead + ' days</div></div>';

        body.querySelector('#fc-rows').innerHTML = recs.slice(0, 8).map(function (r) {
          return '<tr class="row-selectable' + (r.med.id === state.medId ? ' row-selected' : '') + '" data-id="' + r.med.id + '"><td>' + esc(I.medLabel(r.med)) + '</td><td>' + r.demand + ' units / ' + state.horizon + 'd</td><td>' +
            U.num(r.stock) + ' units</td><td>' + r.lead + ' days</td><td>' + UI.pill(r.action, r.tone) + '</td><td>' + esc(r.reason) + '</td></tr>';
        }).join('');
      }

      body.addEventListener('click', function (e) {
        const chip = e.target.closest('.chip');
        if (chip) { state.horizon = Number(chip.dataset.h); draw(); return; }
        const row = e.target.closest('tr[data-id]');
        if (row) { state.medId = row.dataset.id; draw(); }
      });
      draw();
    }
  };
})();
