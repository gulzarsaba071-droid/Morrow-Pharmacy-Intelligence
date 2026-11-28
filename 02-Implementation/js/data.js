/* ==========================================================
   data.js — builds the demo database (suppliers, medicines,
   batches, purchases, ninety days of sales, users, audit log).
   Expiry dates are relative to today so the demo always looks live.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Data = (function () {
  const U = Morrow.Util;

  function createSeed() {
    const rand = U.seededRandom(2026);

    const suppliers = [
      { id: 's1', name: 'MedLink Distributors', contact: 'Hassan Ali', phone: '0300 123 4567', leadDays: 2.5, leadText: '2–3 days', status: 'Active' },
      { id: 's2', name: 'CareDist Pharma', contact: 'Ayesha Noor', phone: '0301 234 5678', leadDays: 4, leadText: '4 days', status: 'Active' },
      { id: 's3', name: 'HealthBridge', contact: 'Usman Tariq', phone: '0302 345 6789', leadDays: 5, leadText: '5 days', status: 'Active' },
      { id: 's4', name: 'Prime Med Supply', contact: 'Sara Iqbal', phone: '0303 456 7890', leadDays: 3, leadText: '3 days', status: 'Review' },
      { id: 's5', name: 'City Pharma Wholesale', contact: 'Bilal Ahmed', phone: '0304 567 8901', leadDays: 4, leadText: '4 days', status: 'Active' }
    ];

    // price = selling price per unit, cost = purchase cost per unit, base = typical daily demand
    const medicines = [
      { id: 'm1', name: 'Paracetamol', strength: '500mg', form: 'Tablet', category: 'Analgesic', price: 30, cost: 18, base: 22, status: 'Active', updated: U.isoOffset(0) },
      { id: 'm2', name: 'Amoxicillin', strength: '500mg', form: 'Capsule', category: 'Antibiotic', price: 90, cost: 62, base: 8, status: 'Active', updated: U.isoOffset(0) },
      { id: 'm3', name: 'Cetirizine', strength: '10mg', form: 'Tablet', category: 'Antihistamine', price: 80, cost: 65, base: 6, status: 'Active', updated: U.isoOffset(-1) },
      { id: 'm4', name: 'Omeprazole', strength: '20mg', form: 'Capsule', category: 'Gastro', price: 125, cost: 90, base: 9, status: 'Active', updated: U.isoOffset(-1) },
      { id: 'm5', name: 'Vitamin D3', strength: '200,000 IU', form: 'Softgel', category: 'Supplement', price: 560, cost: 420, base: 3, status: 'Review', updated: U.isoOffset(-7) },
      { id: 'm6', name: 'ORS', strength: 'Sachet', form: 'Powder', category: 'Rehydration', price: 40, cost: 28, base: 7, status: 'Active', updated: U.isoOffset(-8) },
      { id: 'm7', name: 'Azithromycin', strength: '250mg', form: 'Tablet', category: 'Antibiotic', price: 240, cost: 185, base: 2, status: 'Active', updated: U.isoOffset(-3) },
      { id: 'm8', name: 'Cough Syrup', strength: '100ml', form: 'Syrup', category: 'Respiratory', price: 275, cost: 210, base: 1.5, status: 'Active', updated: U.isoOffset(-4) },
      { id: 'm9', name: 'Ibuprofen', strength: '400mg', form: 'Tablet', category: 'Analgesic', price: 30, cost: 22, base: 12, status: 'Active', updated: U.isoOffset(-5) },
      { id: 'm10', name: 'Metformin', strength: '500mg', form: 'Tablet', category: 'Antidiabetic', price: 18, cost: 12, base: 9, status: 'Active', updated: U.isoOffset(-6) },
      { id: 'm11', name: 'Salbutamol', strength: '100mcg', form: 'Inhaler', category: 'Respiratory', price: 330, cost: 260, base: 1.2, status: 'Active', updated: U.isoOffset(-9) },
      { id: 'm12', name: 'Loratadine', strength: '10mg', form: 'Tablet', category: 'Antihistamine', price: 70, cost: 50, base: 3, status: 'Review', updated: U.isoOffset(-10) }
    ];

    // expiryOffset = days from today. Negative = already expired.
    const batchRows = [
      ['b1', 'm1', 'PA-2401', 420, 100, 111, 's1', false],
      ['b2', 'm2', 'AM-1180', 24, 60, 46, 's2', false],
      ['b3', 'm3', 'CE-8812', 18, 40, 21, 's1', false],
      ['b4', 'm4', 'OM-3371', 160, 50, 267, 's3', false],
      ['b5', 'm5', 'VD-1182', 18, 30, 12, 's2', false],
      ['b6', 'm6', 'OR-0914', 210, 80, 200, 's1', false],
      ['b7', 'm7', 'AZ-2408', 24, 20, 7, 's2', false],
      ['b8', 'm8', 'CS-0921', 11, 10, 17, 's4', false],
      ['b9', 'm9', 'IB-5521', 300, 100, 320, 's1', false],
      ['b10', 'm10', 'ME-7710', 240, 80, 180, 's5', false],
      ['b11', 'm11', 'SA-3302', 35, 20, 150, 's3', false],
      ['b12', 'm1', 'PA-2299', 40, 100, -12, 's1', false],
      ['b13', 'm2', 'AM-1011', 15, 60, -30, 's2', false],
      ['b14', 'm6', 'OR-0511', 12, 80, -45, 's1', false],
      ['b15', 'm10', 'ME-7001', 60, 80, 90, 's5', true],
      ['b16', 'm9', 'IB-5400', 25, 100, 60, 's1', true],
      ['b17', 'm6', 'OR-1002', 36, 80, 25, 's1', false],
      ['b18', 'm12', 'LO-4410', 90, 30, 240, 's3', false]
    ];
    const batches = batchRows.map(function (r) {
      return { id: r[0], medId: r[1], code: r[2], qty: r[3], reorder: r[4], expiry: U.isoOffset(r[5]), supplierId: r[6], quarantined: r[7] };
    });

    const purchaseRows = [
      ['PO-2026-118', 's1', 8, 42600, -2, 'Received'],
      ['PO-2026-117', 's2', 5, 31200, -3, 'Received'],
      ['PO-2026-116', 's3', 3, 18450, -4, 'Pending'],
      ['PO-2026-115', 's1', 6, 56800, -6, 'Received'],
      ['PO-2026-114', 's2', 4, 22100, -8, 'Review'],
      ['PO-2026-113', 's5', 7, 38900, -11, 'Received'],
      ['PO-2026-112', 's4', 2, 9800, -14, 'Received'],
      ['PO-2026-111', 's3', 5, 27300, -18, 'Received']
    ];
    const purchases = purchaseRows.map(function (r) {
      return { id: r[0], supplierId: r[1], items: r[2], units: Math.round(r[3] / 12), total: r[3], receivedOn: U.isoOffset(r[4]), status: r[5] };
    });

    // ---- Ninety days of sales history (drives charts and forecasting) ----
    const staff = ['A. Khan', 'S. Rani'];
    const sales = [];
    let saleNo = 1, returnNo = 1;
    for (let d = 89; d >= 0; d--) {
      const day = U.today();
      day.setDate(day.getDate() - d);
      const weekend = day.getDay() === 0 || day.getDay() === 6;
      medicines.forEach(function (m) {
        if (rand() < 0.12) return;
        const trend = 1 + (90 - d) * 0.0035;
        const qty = Math.max(1, Math.round(m.base * (0.72 + rand() * 0.56) * trend * (weekend ? 0.82 : 1)));
        const when = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9 + Math.floor(rand() * 10), Math.floor(rand() * 60));
        if (d === 0 && when > new Date()) return;      // nothing in the future today
        const isReturn = rand() < 0.03;
        sales.push({
          id: isReturn ? 'RT-' + String(returnNo++).padStart(5, '0') : 'SL-' + String(saleNo++).padStart(5, '0'),
          medId: m.id, qty: isReturn ? 1 + Math.floor(rand() * 3) : qty,
          net: (isReturn ? 1 : qty) * m.price, staff: staff[Math.floor(rand() * 2)],
          type: isReturn ? 'Return' : 'Sale', voided: false, ts: when.getTime()
        });
      });
    }
    // Two voided records, kept for the audit trail
    sales.filter(function (s) { return s.type === 'Sale'; }).slice(10, 12).forEach(function (s) { s.voided = true; });

    const now = Date.now();
    const at = function (h, m, daysAgo) {
      const d = U.today(); d.setDate(d.getDate() - daysAgo); d.setHours(h, m);
      return Math.min(d.getTime(), now);
    };

    const movements = [
      { id: 'mv1', activity: 'Sale', medicine: 'Paracetamol 500mg', qty: -24, user: 'A. Khan', ts: at(10, 42, 0) },
      { id: 'mv2', activity: 'Purchase', medicine: 'Omeprazole 20mg', qty: 120, user: 'S. Rani', ts: at(9, 18, 0) },
      { id: 'mv3', activity: 'Adjustment', medicine: 'ORS Sachet', qty: -3, user: 'A. Khan', ts: at(17, 5, 1) },
      { id: 'mv4', activity: 'Return', medicine: 'Cetirizine 10mg', qty: 2, user: 'S. Rani', ts: at(11, 30, 1) }
    ];

    const users = [
      { id: 'u1', name: 'Saba Rani', email: 'saba@pharmacy.com', password: 'morrow123', role: 'Manager', access: 'manager', status: 'Active' },
      { id: 'u2', name: 'Ahmad Affan', email: 'affan@pharmacy.com', password: 'morrow123', role: 'Owner', access: 'owner', status: 'Active' },
      { id: 'u3', name: 'A. Khan', email: 'khan@pharmacy.com', password: 'morrow123', role: 'Sales staff', access: 'staff', status: 'Active' },
      { id: 'u4', name: 'M. Ali', email: 'ali@pharmacy.com', password: 'morrow123', role: 'Inventory staff', access: 'staff', status: 'Active' }
    ];

    const audit = [
      { id: 'a1', action: 'Stock adjusted', user: 'A. Khan', record: 'ORS · OR-0914', ts: at(10, 42, 0) },
      { id: 'a2', action: 'Batch created', user: 'S. Rani', record: 'OM-3371', ts: at(9, 18, 0) },
      { id: 'a3', action: 'Return approved', user: 'S. Rani', record: 'RT-00118', ts: at(15, 10, 1) },
      { id: 'a4', action: 'Supplier updated', user: 'A. Affan', record: 'MedLink', ts: at(12, 0, 1) },
      { id: 'a5', action: 'Role changed', user: 'S. Rani', record: 'M. Ali', ts: at(14, 0, 7) }
    ];

    return {
      version: 1, suppliers: suppliers, medicines: medicines, batches: batches, purchases: purchases,
      sales: sales, movements: movements, users: users, audit: audit,
      counters: { sale: saleNo, ret: returnNo, po: 119, batch: 19, med: 13, sup: 6 }
    };
  }

  return { createSeed: createSeed };
})();
