/* views/reports.js — reports & insights */
(function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, esc = U.escapeHTML;

  /** Sum the sales trend into 8 equal buckets for a number of days. */
  function trend(days) {
    const start = U.today().getTime() - (days - 1) * U.DAY_MS, end = Date.now() + 1;
    const step = (end - start) / 8, vals = [], labels = [];
    for (let i = 0; i < 8; i++) {
      vals.push(I.salesBetween(start + i * step, start + (i + 1) * step));
      labels.push(U.fmtDayMonth(new Date(start + i * step)));
    }
    return { vals: vals, labels: labels, start: start };
  }

  /** Data behind the four "View report" tiles. */
  function reportData(key, days) {
    const from = U.today().getTime() - (days - 1) * U.DAY_MS, to = Date.now() + 1;
    const meds = Morrow.db.medicines;
    if (key === 'valuation') return { title: 'Inventory valuation', headers: ['Medicine', 'Saleable units', 'Unit cost', 'Stock value'],
      rows: meds.map(function (m) { const u = I.stockOf(m.id); return [I.medLabel(m), u, m.cost, u * m.cost]; }).sort(function (a, b) { return b[3] - a[3]; }) };
    if (key === 'sales') return { title: 'Sales summary', headers: ['Medicine', 'Units sold', 'Returns', 'Net sales'],
      rows: meds.map(function (m) {
        const own = Morrow.db.sales.filter(function (s) { return s.medId === m.id && !s.voided && s.ts >= from && s.ts < to; });
        const sold = own.filter(function (s) { return s.type === 'Sale'; }).reduce(function (a, s) { return a + s.qty; }, 0);
        const ret = own.filter(function (s) { return s.type === 'Return'; }).reduce(function (a, s) { return a + s.qty; }, 0);
        return [I.medLabel(m), sold, ret, (sold - ret) * m.price];
      }).sort(function (a, b) { return b[3] - a[3]; }) };
    if (key === 'expiry') return { title: 'Expiry exposure', headers: ['Medicine / batch', 'Expiry date', 'Quantity', 'Value exposed'],
      rows: Morrow.db.batches.filter(function (b) { return I.daysLeft(b) <= 30; }).sort(function (a, b) { return a.expiry.localeCompare(b.expiry); })
        .map(function (b) { return [I.medLabel(I.medById(b.medId)) + ' · ' + b.code, b.expiry, b.qty, b.qty * I.medById(b.medId).cost]; }) };
    return { title: 'Forecast review', headers: ['Medicine', 'Forecast demand (30d)', 'Saleable stock', 'Suggested action'],
      rows: Morrow.Forecast.all(30).map(function (r) { return [I.medLabel(r.med), r.demand, r.stock, r.action]; }) };
  }

  function openReport(key, days) {
    const data = reportData(key, days);
    const body = document.createElement('div');
    body.innerHTML = '<div class="table-wrap"><table class="table"><thead><tr>' + data.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      data.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(typeof c === 'number' && c >= 1000 ? U.num(c) : c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div><div class="modal-actions grid-gap-top"><button class="btn btn-secondary" data-close>Close</button><button class="btn btn-primary" data-csv>Export CSV</button></div>';
    const m = UI.modal({ title: data.title, sub: 'Period: ' + (days === 30 ? 'last 30 days' : 'this quarter') + ' · generated from recorded transactions', body: body, wide: true });
    body.querySelector('[data-close]').addEventListener('click', m.close);
    body.querySelector('[data-csv]').addEventListener('click', function () {
      UI.downloadCSV(key + '-report.csv', data.headers, data.rows);
      Morrow.Audit.log('Report exported', data.title);
      UI.toast(data.title + ' downloaded');
    });
  }

  Morrow.Views.reports = {
    title: 'Reports & insights',
    sub: 'Explore inventory performance, sales movement and risk summaries.',
    render: function (body) {
      const state = { days: 30 };
      const s = I.summary();

      body.innerHTML = '<section class="card"><div class="toolbar"><div class="grow"><h2 class="card-title">Reporting period</h2><p class="card-sub">Choose a period for the summary shown below</p></div>' +
        '<div class="chip-group"><button class="chip" data-d="30">Last 30 days</button><button class="chip" data-d="90">This quarter</button></div>' +
        '<span class="card-sub">Updated from recorded transactions</span></div></section>' +
        '<div id="rp-kpis" class="grid-gap-top"></div>' +
        '<section class="grid grid-main"><article class="card"><h2 class="card-title">Sales trend</h2><p class="card-sub">Recorded sales value · monthly view</p><div id="rp-chart"></div></article>' +
          '<article class="card"><h2 class="card-title">Stock health distribution</h2><p class="card-sub">Current tracked saleable stock</p><div id="rp-dist"></div></article></section>' +
        '<section class="card grid-gap-top"><h2 class="card-title">Available report views</h2><p class="card-sub">Open a report to review details and export a period summary</p>' +
          '<div class="tile-grid grid-gap-top">' +
          [['valuation', 'sage', 'Inventory valuation', 'Saleable stock value by medicine and batch'], ['sales', 'blue', 'Sales summary', 'Recorded sales, returns and trends'],
           ['expiry', 'terracotta', 'Expiry exposure', 'Quantity and purchase value at risk'], ['forecast', 'gold', 'Forecast review', 'Demand estimates and recommendations']].map(function (t) {
            return '<button class="tile" data-report="' + t[0] + '"><div class="t-head tone-' + t[1] + '"><span class="t-dot"></span><span>' + t[2] + '</span></div><p>' + t[3] + '</p><span class="t-link">View report →</span></button>';
          }).join('') + '</div></section><p class="footnote">DEMO DATA · NOT LIVE PHARMACY RECORDS</p>';

      function draw() {
        body.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.d) === state.days); });
        const from = U.today().getTime() - (state.days - 1) * U.DAY_MS, to = Date.now() + 1;
        const prevFrom = from - state.days * U.DAY_MS;
        const sales = I.salesBetween(from, to), prev = I.salesBetween(prevFrom, from);
        const change = prev ? (sales - prev) / prev * 100 : 0;
        const pos = Morrow.db.purchases.filter(function (p) { return U.parseISO(p.receivedOn).getTime() >= from; });
        const purchaseValue = pos.reduce(function (a, p) { return a + p.total; }, 0);
        const slow = Morrow.db.medicines.filter(function (m) { const sold = Morrow.Forecast.history(m.id, 14).reduce(function (a, b) { return a + b; }, 0); return I.stockOf(m.id) > 0 && I.stockOf(m.id) / Math.max(sold / 14, 0.1) > 90; }).length;

        body.querySelector('#rp-kpis').innerHTML = UI.kpiGrid([
          { label: 'Recorded sales', value: U.moneyCompact(sales), count: sales, fmt: 'compact', foot: (change >= 0 ? '+ ' : '− ') + Math.abs(change).toFixed(1) + '% vs prior period', tone: 'sage' },
          { label: 'Purchase value', value: U.moneyCompact(purchaseValue), count: purchaseValue, fmt: 'compact', foot: 'Across ' + pos.length + ' records', tone: 'blue' },
          { label: 'Expired stock cost', value: U.money(s.expiredCost), count: s.expiredCost, fmt: 'money', foot: 'Recorded expired batches', tone: 'terracotta' },
          { label: 'Slow-moving items', value: String(slow), count: slow, foot: 'Review excess stock', tone: 'gold' }
        ]);
        UI.animateCounts(body);

        const t = trend(state.days);
        Morrow.Charts.line(body.querySelector('#rp-chart'), { labels: t.labels, values: t.vals, tone: 'sage', format: U.money, label: 'Sales trend' });

        const groups = { healthy: 0, low: 0, near: 0, other: 0 };
        Morrow.db.batches.forEach(function (b) {
          const k = I.batchState(b).key;
          if (k === 'healthy') groups.healthy++; else if (k === 'low') groups.low++; else if (k === 'near' || k === 'risk') groups.near++; else groups.other++;
        });
        const total = Morrow.db.batches.length || 1;
        const dist = body.querySelector('#rp-dist');
        dist.innerHTML = [['Healthy', 'healthy', 'sage'], ['Low stock', 'low', 'terracotta'], ['Near expiry', 'near', 'gold'], ['Other review', 'other', 'blue']].map(function (g) {
          return '<div class="dist-row"><span class="name">' + g[0] + '</span><div class="track"><div class="fill fill-' + g[2] + '" data-pct="' + (groups[g[1]] / total * 100) + '"></div></div><span class="pct">' + Math.round(groups[g[1]] / total * 100) + '%</span></div>';
        }).join('');
        requestAnimationFrame(function () { dist.querySelectorAll('.fill').forEach(function (f) { f.style.width = f.dataset.pct + '%'; }); });
      }

      body.addEventListener('click', function (e) {
        const chip = e.target.closest('.chip');
        if (chip) { state.days = Number(chip.dataset.d); draw(); return; }
        const tile = e.target.closest('[data-report]');
        if (tile) openReport(tile.dataset.report, state.days);
      });
      draw();
    }
  };
})();
