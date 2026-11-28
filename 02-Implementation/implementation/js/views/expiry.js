/* views/expiry.js — expiry risk monitor */
(function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, esc = U.escapeHTML;

  Morrow.Views.expiry = {
    title: 'Expiry risk monitor',
    sub: 'Prioritize batches by expiry date and estimate the stock value exposed to expiry.',
    render: function (body) {
      const s = I.summary();
      const state = { window: 30, query: '' };

      body.innerHTML = UI.kpiGrid([
        { label: 'Batches within 30 days', value: String(s.within30), count: s.within30, foot: 'Need review', tone: 'terracotta', dotTone: 'terracotta' },
        { label: 'Units at risk', value: U.num(s.unitsAtRisk), count: s.unitsAtRisk, foot: 'Across flagged batches', tone: 'gold' },
        { label: 'Purchase value at risk', value: U.money(s.exposure), count: s.exposure, fmt: 'money', foot: 'Estimated from recorded cost', tone: 'blue' },
        { label: 'Already expired', value: s.expired + ' batches', count: s.expired, suffix: ' batches', foot: 'Keep separate from saleable stock', tone: 'danger' }
      ]) +
      '<section class="card grid-gap-top"><div class="toolbar"><div class="grow"><h2 class="card-title">Batch expiry register</h2><p class="card-sub">Review upcoming dates and decide the appropriate action</p></div>' +
        '<div class="chip-group"><button class="chip" data-w="30">Next 30 days</button><button class="chip" data-w="60">Next 60 days</button><button class="chip" data-w="0">Expired</button></div>' +
        '<label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input type="search" placeholder="Search medicine / batch" aria-label="Search medicine or batch"></label>' +
        '<button class="btn btn-primary" data-export>Export report</button></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Medicine / batch</th><th>Expiry date</th><th>Quantity</th><th>Unit cost</th><th>Value exposed</th><th>Risk level</th></tr></thead><tbody></tbody></table></div>' +
        '<div class="table-foot"><span>Estimated exposure is based on recorded batch quantity × purchase cost; it is not a confirmed loss.</span></div></section>' +
        '<p class="footnote">DEMO DATA · NOT LIVE PHARMACY RECORDS</p>';

      const tbody = body.querySelector('tbody');

      function rows() {
        const q = state.query.toLowerCase();
        return Morrow.db.batches.filter(function (b) {
          const d = I.daysLeft(b);
          const inWindow = state.window === 0 ? d < 0 : (d >= 0 && d <= state.window);
          return inWindow && (I.medLabel(I.medById(b.medId)) + ' ' + b.code).toLowerCase().indexOf(q) !== -1;
        }).sort(function (a, b) { return a.expiry.localeCompare(b.expiry); });
      }

      function draw() {
        body.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.w) === state.window); });
        const list = rows();
        tbody.innerHTML = list.length ? list.map(function (b) {
          const m = I.medById(b.medId), d = I.daysLeft(b);
          const risk = d < 0 ? { label: 'Expired', tone: 'terracotta' } : I.riskLevel(d);
          return '<tr><td>' + esc(I.medLabel(m) + ' · ' + b.code) + '</td><td>' + U.fmtDate(b.expiry) + '</td><td>' + b.qty + '</td><td>' + U.money(m.cost) + '</td><td>' + U.money(b.qty * m.cost) + '</td><td>' + UI.pill(risk.label, risk.tone) + '</td></tr>';
        }).join('') : '<tr><td class="empty" colspan="6">No batches in this window.</td></tr>';
      }

      body.addEventListener('click', function (e) {
        const chip = e.target.closest('.chip');
        if (chip) { state.window = Number(chip.dataset.w); draw(); }
      });
      body.querySelector('.search input').addEventListener('input', function (e) { state.query = e.target.value; draw(); });
      body.querySelector('[data-export]').addEventListener('click', function () {
        UI.downloadCSV('expiry-report.csv', ['Medicine', 'Batch', 'Expiry date', 'Quantity', 'Unit cost', 'Value exposed'],
          rows().map(function (b) { const m = I.medById(b.medId); return [I.medLabel(m), b.code, b.expiry, b.qty, m.cost, b.qty * m.cost]; }));
        Morrow.Audit.log('Report exported', 'Expiry register');
        UI.toast('Expiry report downloaded');
      });
      draw();
    }
  };
})();
