/* views/dashboard.js — overview page */
(function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, esc = U.escapeHTML;

  function greeting() {
    const h = new Date().getHours();
    const part = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
    const user = Morrow.Auth.current();
    return 'Good ' + part + ', ' + (user ? user.name.split(' ')[0] : '');
  }

  /** Up to three signals: a shortage, a reorder and an expiring batch. */
  function signals() {
    const recs = Morrow.Forecast.all(7);
    const out = [];
    const shortage = recs.find(function (r) { return r.shortage && r.stock > 0; });
    if (shortage) out.push({ tone: 'terracotta', icon: '!', name: I.medLabel(shortage.med), note: 'Projected cover: ' + Math.max(1, Math.floor(shortage.cover)) + ' days', tag: 'Shortage' });
    const reorder = db().batches.filter(function (b) { return I.isSaleable(b) && b.qty < b.reorder && (!shortage || b.medId !== shortage.med.id); })
      .sort(function (a, b) { return a.qty / a.reorder - b.qty / b.reorder; })[0];
    if (reorder) out.push({ tone: 'gold', icon: '↗', name: I.medLabel(I.medById(reorder.medId)), note: reorder.qty + ' units near reorder point', tag: 'Reorder' });
    const exp = db().batches.filter(function (b) { const d = I.daysLeft(b); return d >= 0 && d <= 30; }).sort(function (a, b) { return a.expiry.localeCompare(b.expiry); })
      .find(function (b) { return !out.some(function (o) { return o.name === I.medLabel(I.medById(b.medId)); }); });
    if (exp) out.push({ tone: 'blue', icon: '!', name: I.medById(exp.medId).name + (I.medById(exp.medId).strength.indexOf('mg') === -1 ? '' : ''), note: 'Batch expires in ' + I.daysLeft(exp) + ' days', tag: 'Expiry' });
    return out;
  }
  const db = function () { return Morrow.db; };

  Morrow.Views.dashboard = {
    title: greeting,
    sub: 'Here’s your pharmacy at a glance. Review the signals that need attention today.',
    render: function (body) {
      const s = I.summary();
      const daily = I.dailySales(8).slice(0, 7);   // last 7 completed days (today is still in progress)
      const prevMonth = I.salesBetween(U.today().getTime() - 60 * U.DAY_MS, U.today().getTime() - 30 * U.DAY_MS);
      const thisMonth = I.salesBetween(U.today().getTime() - 30 * U.DAY_MS, Date.now());
      const trend = prevMonth ? ((thisMonth - prevMonth) / prevMonth * 100) : 0;

      const sig = signals();
      const recent = db().movements.slice(0, 4);
      const expiring = db().batches.filter(function (b) { const d = I.daysLeft(b); return d >= 0 && d <= 30; })
        .sort(function (a, b) { return a.expiry.localeCompare(b.expiry); }).slice(0, 3);

      body.innerHTML = UI.kpiGrid([
        { label: 'Saleable stock value', value: U.money(s.stockValue), count: s.stockValue, fmt: 'money', foot: (trend >= 0 ? '+ ' : '− ') + Math.abs(trend).toFixed(1) + '% sales vs prior 30 days', tone: 'sage' },
        { label: 'Active medicines', value: U.num(s.activeMedicines), count: s.activeMedicines, foot: 'Across ' + s.batchTotal + ' batches', tone: 'blue' },
        { label: 'Low-stock items', value: String(s.lowStock), count: s.lowStock, foot: Math.min(s.lowStock, 6) + ' need review today', tone: 'terracotta' },
        { label: 'Expiry exposure', value: U.money(s.exposure), count: s.exposure, fmt: 'money', foot: s.within30 + ' batches within 30 days', tone: 'gold' }
      ]) +
      '<section class="grid grid-main">' +
        '<article class="card"><h2 class="card-title">Sales movement</h2><p class="card-sub">Recorded sales · last 7 days</p><div id="dash-chart"></div></article>' +
        '<article class="card"><h2 class="card-title">Inventory signals</h2><p class="card-sub">Items that may need a decision</p><div>' +
          (sig.length ? sig.map(function (x) {
            return '<div class="signal"><span class="badge pill-' + x.tone + '">' + x.icon + '</span><div class="info"><b>' + esc(x.name) + '</b><span>' + esc(x.note) + '</span></div>' + UI.pill(x.tag, x.tone) + '</div>';
          }).join('') : '<p class="empty">No signals — stock looks healthy.</p>') + '</div></article>' +
      '</section>' +
      '<section class="grid grid-main">' +
        '<article class="card"><h2 class="card-title">Recent inventory activity</h2><p class="card-sub">Latest recorded movements</p>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Activity</th><th>Medicine</th><th>Quantity</th><th>Recorded by</th><th>Time</th></tr></thead><tbody>' +
          recent.map(function (m) {
            return '<tr><td>' + esc(m.activity) + '</td><td>' + esc(m.medicine) + '</td><td>' + (m.qty < 0 ? '− ' : '+ ') + Math.abs(m.qty) + ' units</td><td>' + esc(m.user) + '</td><td>' + U.fmtRelative(m.ts) + '</td></tr>';
          }).join('') + '</tbody></table></div></article>' +
        '<article class="card"><h2 class="card-title">Expiry watch</h2><p class="card-sub">Upcoming batch dates</p>' +
          (expiring.length ? expiring.map(function (b) {
            const m = I.medById(b.medId);
            return '<div class="signal"><div class="info"><b>' + esc(m.name + ' ' + (m.strength.indexOf('mg') !== -1 || m.strength.indexOf('ml') !== -1 ? m.strength : '')) + '</b><span>Batch ' + esc(b.code) + ' · ' + b.qty + ' units</span></div><span class="date">' + U.fmtDate(b.expiry) + '</span></div>';
          }).join('') : '<p class="empty">No batches expiring in the next 30 days.</p>') + '</article>' +
      '</section><p class="footnote">DEMO DATA · NOT LIVE PHARMACY RECORDS</p>';

      Morrow.Charts.line(body.querySelector('#dash-chart'), {
        labels: daily.map(function (d) { return 'SMTWTFS'[d.date.getDay()]; }),
        values: daily.map(function (d) { return d.total; }), tone: 'sage', format: U.money, label: 'Sales for the last 7 days'
      });
    }
  };
})();
