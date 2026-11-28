/* ==========================================================
   inventory.js — Logic tier: stock rules shared by every page.
   Batch states, saleable stock, FEFO sale deduction, KPIs.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Inventory = (function () {
  const U = Morrow.Util;
  const db = function () { return Morrow.db; };

  const medById = function (id) { return db().medicines.find(function (m) { return m.id === id; }); };
  const supById = function (id) { return db().suppliers.find(function (s) { return s.id === id; }); };
  const medLabel = function (m) { return m ? m.name + ' ' + m.strength : 'Unknown'; };
  const daysLeft = function (b) { return U.daysUntil(b.expiry); };
  const isExpired = function (b) { return daysLeft(b) < 0; };
  const isSaleable = function (b) { return !b.quarantined && !isExpired(b); };

  /**
   * Stock state of one batch. Order matters: expired and
   * quarantined stock is never saleable, then expiry urgency,
   * then the reorder threshold.
   */
  function batchState(b) {
    const d = daysLeft(b);
    if (d < 0) return { key: 'expired', label: 'Expired', tone: 'terracotta' };
    if (b.quarantined) return { key: 'quarantined', label: 'Quarantined', tone: 'blue' };
    if (d <= 14) return { key: 'risk', label: 'At risk', tone: 'terracotta' };
    if (d <= 30) return { key: 'near', label: 'Near expiry', tone: 'gold' };
    if (b.qty < b.reorder) return { key: 'low', label: 'Low stock', tone: 'terracotta' };
    return { key: 'healthy', label: 'Healthy', tone: 'sage' };
  }

  /** Expiry risk level for the expiry monitor. */
  function riskLevel(days) {
    if (days <= 14) return { label: 'High', tone: 'terracotta' };
    if (days <= 24) return { label: 'Medium', tone: 'gold' };
    return { label: 'Low', tone: 'sage' };
  }

  function saleableBatches(medId) {
    return db().batches.filter(function (b) { return b.medId === medId && isSaleable(b); });
  }
  function stockOf(medId) {
    return saleableBatches(medId).reduce(function (sum, b) { return sum + b.qty; }, 0);
  }
  function reorderOf(medId) {
    return saleableBatches(medId).reduce(function (sum, b) { return sum + b.reorder; }, 0);
  }
  function batchCount(medId) {
    return db().batches.filter(function (b) { return b.medId === medId; }).length;
  }

  /** Dashboard / stock KPIs, all derived from real records. */
  function summary() {
    const batches = db().batches;
    const saleable = batches.filter(isSaleable);
    const within30 = batches.filter(function (b) { const d = daysLeft(b); return d >= 0 && d <= 30; });
    const expired = batches.filter(isExpired);
    return {
      stockValue: saleable.reduce(function (s, b) { return s + b.qty * medById(b.medId).cost; }, 0),
      saleableUnits: saleable.reduce(function (s, b) { return s + b.qty; }, 0),
      activeMedicines: db().medicines.filter(function (m) { return m.status === 'Active'; }).length,
      batchTotal: batches.length,
      lowStock: saleable.filter(function (b) { return b.qty < b.reorder; }).length,
      within30: within30.length,
      unitsAtRisk: within30.reduce(function (s, b) { return s + b.qty; }, 0),
      exposure: within30.reduce(function (s, b) { return s + b.qty * medById(b.medId).cost; }, 0),
      expired: expired.length,
      expiredCost: expired.reduce(function (s, b) { return s + b.qty * medById(b.medId).cost; }, 0),
      quarantined: batches.filter(function (b) { return b.quarantined && !isExpired(b); }).length
    };
  }

  /**
   * Record a sale or a return. A sale takes stock from the batches
   * that expire first (FEFO — first expired, first out). A return puts
   * stock back on the batch with the latest expiry.
   * Returns { ok, error?, record? }.
   */
  function recordSale(medId, qty, type) {
    const med = medById(medId);
    const user = Morrow.Auth.current();
    if (!med) return { ok: false, error: 'Choose a medicine.' };
    if (!Number.isInteger(qty) || qty < 1) return { ok: false, error: 'Quantity must be a whole number of at least 1.' };

    const batches = saleableBatches(medId).sort(function (a, b) { return a.expiry.localeCompare(b.expiry); });
    if (type === 'Sale') {
      const available = stockOf(medId);
      if (qty > available) return { ok: false, error: 'Only ' + available + ' saleable units of ' + medLabel(med) + ' are in stock.' };
      let remaining = qty;
      for (let i = 0; i < batches.length && remaining > 0; i++) {
        const take = Math.min(batches[i].qty, remaining);
        batches[i].qty -= take;
        remaining -= take;
      }
    } else {
      if (!batches.length) return { ok: false, error: 'No saleable batch exists to restock this return.' };
      batches[batches.length - 1].qty += qty;
    }

    const counters = db().counters;
    const id = type === 'Sale' ? 'SL-' + String(counters.sale++).padStart(5, '0') : 'RT-' + String(counters.ret++).padStart(5, '0');
    const record = { id: id, medId: medId, qty: qty, net: qty * med.price, staff: user ? user.name : 'System', type: type, voided: false, ts: Date.now() };
    db().sales.unshift(record);
    Morrow.Audit.movement(type, medLabel(med), type === 'Sale' ? -qty : qty);
    Morrow.Audit.log(type === 'Sale' ? 'Sale recorded' : 'Return approved', id);
    return { ok: true, record: record };
  }

  /** Sum of net sales per day for the last `days` days (oldest first). */
  function dailySales(days) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const start = U.today(); start.setDate(start.getDate() - i);
      const end = start.getTime() + U.DAY_MS;
      let total = 0;
      db().sales.forEach(function (s) {
        if (s.voided || s.ts < start.getTime() || s.ts >= end) return;
        total += s.type === 'Return' ? -s.net : s.net;
      });
      out.push({ date: start, total: total });
    }
    return out;
  }

  /** Net sales value between two timestamps. */
  function salesBetween(from, to) {
    return db().sales.reduce(function (sum, s) {
      if (s.voided || s.ts < from || s.ts >= to) return sum;
      return sum + (s.type === 'Return' ? -s.net : s.net);
    }, 0);
  }

  return {
    medById: medById, supById: supById, medLabel: medLabel, daysLeft: daysLeft, isExpired: isExpired,
    isSaleable: isSaleable, batchState: batchState, riskLevel: riskLevel, saleableBatches: saleableBatches,
    stockOf: stockOf, reorderOf: reorderOf, batchCount: batchCount, summary: summary,
    recordSale: recordSale, dailySales: dailySales, salesBetween: salesBetween
  };
})();
