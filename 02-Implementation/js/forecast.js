/* ==========================================================
   forecast.js — demand forecasting engine (not a mock-up).
   Uses the real sales history: a 7-day moving average combined
   with a least-squares trend over the last 14 days.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Forecast = (function () {
  const U = Morrow.Util;
  const I = Morrow.Inventory;

  /** Units sold per day for one medicine over the last `days` days (oldest first). */
  function history(medId, days) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const start = U.today(); start.setDate(start.getDate() - i);
      const from = start.getTime(), to = from + U.DAY_MS;
      let units = 0;
      Morrow.db.sales.forEach(function (s) {
        if (s.medId !== medId || s.voided || s.ts < from || s.ts >= to) return;
        units += s.type === 'Return' ? -s.qty : s.qty;
      });
      out.push(Math.max(0, units));
    }
    return out;
  }

  const mean = function (arr) { return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0; };

  /** Least-squares slope (units per day²) of a series. */
  function slope(series) {
    const n = series.length;
    if (n < 2) return 0;
    const xs = series.map(function (_, i) { return i; });
    const mx = mean(xs), my = mean(series);
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (series[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
    return den === 0 ? 0 : num / den;
  }

  /** Expected units per day for day i in the future (i = 1, 2, 3 …). */
  function dailyRate(medId, i) {
    const h = history(medId, 14);
    const base = mean(h.slice(-7));
    return Math.max(0, base + slope(h) * i);
  }

  /** Cumulative expected demand at each day from 0 to `days`. */
  function cumulative(medId, days) {
    const out = [0];
    for (let i = 1; i <= days; i++) out.push(out[i - 1] + dailyRate(medId, i));
    return out;
  }

  /** Supplier lead time in days (slowest supplier among the medicine's batches). */
  function leadTime(medId) {
    const days = Morrow.db.batches.filter(function (b) { return b.medId === medId; })
      .map(function (b) { const s = I.supById(b.supplierId); return s ? s.leadDays : 3; });
    return days.length ? Math.ceil(Math.max.apply(null, days)) : 3;
  }

  /**
   * Full recommendation for one medicine and planning horizon.
   * The reason text always explains why the item was flagged.
   */
  function recommend(medId, horizon) {
    const med = I.medById(medId);
    const demand = Math.round(cumulative(medId, horizon)[horizon]);
    const stock = I.stockOf(medId);
    const perDay = Math.max(dailyRate(medId, 1), 0.01);
    const cover = stock / perDay;
    const lead = leadTime(medId);

    let action = 'No action', tone = 'sage', reason = 'Available stock covers expected demand';
    if (cover < lead) { action = 'Review reorder'; tone = 'terracotta'; reason = 'Projected cover below lead time'; }
    else if (stock < I.reorderOf(medId)) { action = 'Review reorder'; tone = 'gold'; reason = 'Stock below configured threshold'; }
    else if (stock < demand) { action = 'Review reorder'; tone = 'gold'; reason = 'Stock may not cover the planning window'; }

    return { med: med, demand: demand, stock: stock, lead: lead, cover: cover, action: action, tone: tone, reason: reason, shortage: cover < lead };
  }

  /** Recommendations for every medicine, flagged items first. */
  function all(horizon) {
    const weight = { terracotta: 0, gold: 1, sage: 2 };
    return Morrow.db.medicines.map(function (m) { return recommend(m.id, horizon); })
      .filter(function (r) { return I.stockOf(r.med.id) > 0 || r.demand > 0; })
      .sort(function (a, b) { return weight[a.tone] - weight[b.tone] || a.cover - b.cover; });
  }

  /** How many medicines have at least 14 days of recorded sales. */
  function readiness() {
    const ready = Morrow.db.medicines.filter(function (m) { return history(m.id, 14).filter(function (v) { return v > 0; }).length >= 7; }).length;
    return { ready: ready, total: Morrow.db.medicines.length };
  }

  return { history: history, cumulative: cumulative, recommend: recommend, all: all, leadTime: leadTime, readiness: readiness, dailyRate: dailyRate };
})();
