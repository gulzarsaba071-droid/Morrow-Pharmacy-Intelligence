/* ==========================================================
   views/pages.js — configs for the five record pages.
   ========================================================== */
(function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, esc = U.escapeHTML;
  const db = function () { return Morrow.db; };
  const R = Morrow.RecordsView;
  const save = function () { Morrow.Storage.save(Morrow.db); };

  const num = function (v) { return Number(v); };
  const isInt = function (v) { return /^\d+$/.test(v); };
  const options = function (list, valueKey, labelFn) {
    return list.map(function (x) { return { value: x[valueKey], label: labelFn(x) }; });
  };
  const toneClass = function (tone, text) { return '<span class="text-' + (tone === 'terracotta' ? 'terracotta' : tone === 'gold' ? 'gold' : tone === 'blue' ? 'blue' : 'sage') + '">' + esc(text) + '</span>'; };
  const updatedText = function (iso) {
    const d = -U.daysUntil(iso);
    return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : U.fmtDayMonth(U.parseISO(iso));
  };
  const monthOf = function (iso) { return iso.slice(0, 7); };

  /* ---------------- Medicines ---------------- */
  Morrow.Views.medicines = {
    title: 'Medicine catalogue',
    sub: 'A structured list of medicines and their linked batch records.',
    render: R.create({
      addPerm: 'medicines.add', addLabel: 'Add medicine', searchPlaceholder: 'Search records',
      kpis: function () {
        const meds = db().medicines;
        const added = meds.filter(function (m) { return U.daysUntil(m.updated) >= -30; }).length;
        const names = {}, cats = {};
        meds.forEach(function (m) { names[m.name] = 1; cats[m.category] = 1; });
        return [
          { label: 'Medicine records', value: U.num(meds.length), count: meds.length, foot: added + ' updated this month', tone: 'sage' },
          { label: 'Active ingredients', value: String(Object.keys(names).length), count: Object.keys(names).length, foot: 'Across current catalogue', tone: 'blue' },
          { label: 'Needs review', value: String(meds.filter(function (m) { return m.status === 'Review'; }).length), count: meds.filter(function (m) { return m.status === 'Review'; }).length, foot: 'Missing or reviewable details', tone: 'terracotta' },
          { label: 'Categories', value: String(Object.keys(cats).length), count: Object.keys(cats).length, foot: 'Organized medicine groups', tone: 'gold' }
        ];
      },
      filters: [{ label: 'All records' }, { label: 'Active', test: function (m) { return m.status === 'Active'; } }, { label: 'Needs review', test: function (m) { return m.status === 'Review'; } }],
      rows: function () { return db().medicines.slice().sort(function (a, b) { return b.updated.localeCompare(a.updated); }); },
      searchText: function (m) { return [m.name, m.strength, m.form, m.category, m.status].join(' '); },
      columns: [
        { label: 'Medicine', cell: function (m) { return esc(m.name); } },
        { label: 'Strength / form', cell: function (m) { return esc(m.strength + ' · ' + m.form); } },
        { label: 'Category', cell: function (m) { return esc(m.category); } },
        { label: 'Batches', cell: function (m) { return I.batchCount(m.id); } },
        { label: 'Status', cell: function (m) { return m.status === 'Review' ? toneClass('gold', 'Review') : 'Active'; } },
        { label: 'Updated', cell: function (m) { return updatedText(m.updated); } }
      ],
      actions: [
        { label: 'Mark reviewed', perm: 'medicines.review', show: function (m) { return m.status === 'Review'; },
          run: function (m, refresh) { m.status = 'Active'; m.updated = U.isoOffset(0); Morrow.Audit.log('Medicine reviewed', I.medLabel(m)); save(); UI.toast(I.medLabel(m) + ' marked as reviewed'); refresh(); } },
        { label: 'Remove', perm: 'delete',
          run: function (m, refresh) {
            if (I.batchCount(m.id) > 0) { UI.toast('Remove the batches of ' + m.name + ' first.', { type: 'error' }); return; }
            R.removeWithUndo('medicines', m, I.medLabel(m), 'Medicine removed', refresh);
          } }
      ],
      openAdd: function (refresh) {
        UI.formModal({
          title: 'Add medicine', sub: 'Create a catalogue record. Batches are added from Stock & batches.', submitLabel: 'Add medicine',
          fields: [
            { name: 'name', label: 'Medicine name', required: true, placeholder: 'e.g. Panadol', validate: function (v) { return v.length < 2 ? 'Name must be at least 2 characters.' : ''; } },
            { name: 'strength', label: 'Strength', required: true, placeholder: 'e.g. 500mg' },
            { name: 'form', label: 'Form', type: 'select', options: ['Tablet', 'Capsule', 'Syrup', 'Softgel', 'Powder', 'Inhaler', 'Injection', 'Cream'].map(function (f) { return { value: f, label: f }; }) },
            { name: 'category', label: 'Category', required: true, placeholder: 'e.g. Analgesic' },
            { name: 'price', label: 'Selling price per unit (Rs)', type: 'number', required: true, min: 1, step: '0.01', validate: function (v) { return !(num(v) > 0) ? 'Price must be greater than 0.' : ''; } },
            { name: 'cost', label: 'Purchase cost per unit (Rs)', type: 'number', required: true, min: 1, step: '0.01', validate: function (v, f) { return !(num(v) > 0) ? 'Cost must be greater than 0.' : num(v) > num(f.elements.price.value) ? 'Cost cannot be higher than the selling price.' : ''; } }
          ],
          onSubmit: function (v) {
            const dup = db().medicines.some(function (m) { return m.name.toLowerCase() === v.name.toLowerCase() && m.strength.toLowerCase() === v.strength.toLowerCase(); });
            if (dup) return 'This medicine and strength already exist.';
            const m = { id: 'm' + (db().counters.med++), name: v.name, strength: v.strength, form: v.form, category: v.category, price: num(v.price), cost: num(v.cost), base: 3, status: 'Active', updated: U.isoOffset(0) };
            db().medicines.unshift(m);
            Morrow.Audit.log('Medicine created', I.medLabel(m)); save();
            UI.toast(I.medLabel(m) + ' added'); refresh();
          }
        });
      }
    })
  };

  /* ---------------- Stock & batches ---------------- */
  const stateFilter = function (key) { return function (b) { return I.batchState(b).key === key; }; };
  Morrow.Views.stock = {
    title: 'Stock & batches',
    sub: 'Batch-level quantities, expiry dates and saleable stock.',
    render: R.create({
      addPerm: 'batches.add', addLabel: 'Add batch', searchPlaceholder: 'Search records',
      kpis: function () {
        const s = I.summary();
        return [
          { label: 'Saleable units', value: U.num(s.saleableUnits), count: s.saleableUnits, foot: 'Across tracked batches', tone: 'sage' },
          { label: 'Low-stock batches', value: String(s.lowStock), count: s.lowStock, foot: 'Below configured threshold', tone: 'terracotta' },
          { label: 'Near expiry', value: String(s.within30), count: s.within30, foot: 'Within 30 days', tone: 'gold' },
          { label: 'Quarantined', value: String(s.quarantined), count: s.quarantined, foot: 'Not available for sale', tone: 'blue' }
        ];
      },
      filters: [{ label: 'All records' }, { label: 'Healthy', test: stateFilter('healthy') }, { label: 'Low stock', test: stateFilter('low') },
        { label: 'Near expiry', test: stateFilter('near') }, { label: 'At risk', test: stateFilter('risk') }, { label: 'Expired', test: stateFilter('expired') }, { label: 'Quarantined', test: stateFilter('quarantined') }],
      rows: function () { return db().batches.slice().reverse(); },
      searchText: function (b) { return I.medLabel(I.medById(b.medId)) + ' ' + b.code + ' ' + I.batchState(b).label + ' ' + (I.supById(b.supplierId) || {}).name; },
      columns: [
        { label: 'Medicine / batch', cell: function (b) { return esc(I.medById(b.medId).name + ' · ' + b.code); } },
        { label: 'Available', cell: function (b) { return U.num(b.qty) + ' units'; } },
        { label: 'Reorder point', cell: function (b) { return U.num(b.reorder) + ' units'; } },
        { label: 'Expiry date', cell: function (b) { return U.fmtDate(b.expiry); } },
        { label: 'Stock state', cell: function (b) { const s = I.batchState(b); return s.key === 'healthy' ? 'Healthy' : toneClass(s.tone, s.label); } },
        { label: 'Supplier', cell: function (b) { return esc((I.supById(b.supplierId) || {}).name || '—'); } }
      ],
      actions: [
        { label: 'Quarantine', perm: 'delete', show: function (b) { return !b.quarantined && !I.isExpired(b); },
          run: function (b, refresh) { b.quarantined = true; Morrow.Audit.log('Batch quarantined', b.code); save(); UI.toast(b.code + ' quarantined — no longer saleable'); refresh(); } },
        { label: 'Release', perm: 'delete', show: function (b) { return b.quarantined; },
          run: function (b, refresh) { b.quarantined = false; Morrow.Audit.log('Batch released', b.code); save(); UI.toast(b.code + ' released to saleable stock'); refresh(); } },
        { label: 'Remove', perm: 'delete', run: function (b, refresh) { R.removeWithUndo('batches', b, 'Batch ' + b.code, 'Batch removed', refresh); } }
      ],
      openAdd: function (refresh) {
        UI.formModal({
          title: 'Add batch', sub: 'Record a received batch against a medicine.', submitLabel: 'Add batch',
          fields: [
            { name: 'medId', label: 'Medicine', type: 'select', options: options(db().medicines, 'id', I.medLabel) },
            { name: 'code', label: 'Batch code', required: true, placeholder: 'e.g. PA-2402', hint: 'Two letters, a dash and 3–5 digits.', validate: function (v) { return !/^[A-Za-z]{2}-\d{3,5}$/.test(v) ? 'Use the format PA-2402.' : ''; } },
            { name: 'qty', label: 'Quantity received', type: 'number', required: true, min: 1, validate: function (v) { return !isInt(v) || num(v) < 1 || num(v) > 100000 ? 'Enter a whole number from 1 to 100,000.' : ''; } },
            { name: 'reorder', label: 'Reorder point', type: 'number', required: true, min: 0, validate: function (v) { return !isInt(v) || num(v) > 100000 ? 'Enter a whole number from 0 to 100,000.' : ''; } },
            { name: 'expiry', label: 'Expiry date', type: 'date', required: true, validate: function (v) { return U.daysUntil(v) < 0 ? 'Expiry date cannot be in the past.' : ''; } },
            { name: 'supplierId', label: 'Supplier', type: 'select', options: options(db().suppliers, 'id', function (s) { return s.name; }) }
          ],
          onSubmit: function (v) {
            if (db().batches.some(function (b) { return b.code.toLowerCase() === v.code.toLowerCase(); })) return 'Batch code ' + v.code.toUpperCase() + ' already exists.';
            db().batches.push({ id: 'b' + (db().counters.batch++), medId: v.medId, code: v.code.toUpperCase(), qty: num(v.qty), reorder: num(v.reorder), expiry: v.expiry, supplierId: v.supplierId, quarantined: false });
            Morrow.Audit.movement('Purchase', I.medLabel(I.medById(v.medId)), num(v.qty));
            Morrow.Audit.log('Batch created', v.code.toUpperCase()); save();
            UI.toast('Batch ' + v.code.toUpperCase() + ' added'); refresh();
          }
        });
      }
    })
  };

  /* ---------------- Purchases ---------------- */
  const PURCHASE_TONE = { Received: 'sage', Pending: 'gold', Review: 'terracotta' };
  Morrow.Views.purchases = {
    title: 'Purchases',
    sub: 'Record incoming stock and keep supplier-linked purchase history.',
    render: R.create({
      addPerm: 'purchases.add', addLabel: 'Record purchase', searchPlaceholder: 'Search records',
      kpis: function () {
        const p = db().purchases, thisM = monthOf(U.isoOffset(0));
        const d = U.today(); d.setMonth(d.getMonth() - 1);
        const lastM = monthOf(U.toISO(d));
        const sum = function (m, k) { return p.filter(function (x) { return monthOf(x.receivedOn) === m && x.status === 'Received'; }).reduce(function (s, x) { return s + x[k]; }, 0); };
        const units = sum(thisM, 'units'), before = sum(lastM, 'units');
        const change = before ? ((units - before) / before * 100) : null;
        const suppliers = {}; p.forEach(function (x) { suppliers[x.supplierId] = 1; });
        return [
          { label: 'Purchases this month', value: U.moneyCompact(sum(thisM, 'total')), count: sum(thisM, 'total'), fmt: 'compact', foot: 'Recorded purchase value', tone: 'sage' },
          { label: 'Units received', value: U.num(units), count: units, foot: change === null ? 'No previous month to compare' : (change >= 0 ? '+ ' : '− ') + Math.abs(change).toFixed(1) + '% vs last month', tone: 'blue' },
          { label: 'Awaiting receipt', value: String(p.filter(function (x) { return x.status === 'Pending'; }).length), foot: 'Delivery not yet confirmed', tone: 'gold' },
          { label: 'Linked suppliers', value: String(Object.keys(suppliers).length), foot: 'With purchase history', tone: 'terracotta' }
        ];
      },
      filters: [{ label: 'All records' }, { label: 'Received', test: function (p) { return p.status === 'Received'; } }, { label: 'Pending', test: function (p) { return p.status === 'Pending'; } }, { label: 'Review', test: function (p) { return p.status === 'Review'; } }],
      rows: function () { return db().purchases.slice().sort(function (a, b) { return b.receivedOn.localeCompare(a.receivedOn) || b.id.localeCompare(a.id); }); },
      searchText: function (p) { return p.id + ' ' + (I.supById(p.supplierId) || {}).name + ' ' + p.status; },
      columns: [
        { label: 'Purchase ID', cell: function (p) { return esc(p.id); } },
        { label: 'Supplier', cell: function (p) { return esc((I.supById(p.supplierId) || {}).name || '—'); } },
        { label: 'Items', cell: function (p) { return p.items + ' items'; } },
        { label: 'Total value', cell: function (p) { return U.money(p.total); } },
        { label: 'Received on', cell: function (p) { return U.fmtDate(p.receivedOn); } },
        { label: 'Status', cell: function (p) { return p.status === 'Received' ? 'Received' : toneClass(PURCHASE_TONE[p.status], p.status); } }
      ],
      actions: [
        { label: 'Confirm receipt', perm: 'purchases.add', show: function (p) { return p.status !== 'Received'; },
          run: function (p, refresh) { p.status = 'Received'; p.receivedOn = U.isoOffset(0); Morrow.Audit.log('Purchase received', p.id); save(); UI.toast(p.id + ' marked as received'); refresh(); } },
        { label: 'Remove', perm: 'delete', run: function (p, refresh) { R.removeWithUndo('purchases', p, p.id, 'Purchase removed', refresh); } }
      ],
      openAdd: function (refresh) {
        UI.formModal({
          title: 'Record purchase', sub: 'Log an order placed with a supplier.', submitLabel: 'Record purchase',
          fields: [
            { name: 'supplierId', label: 'Supplier', type: 'select', options: options(db().suppliers, 'id', function (s) { return s.name; }) },
            { name: 'items', label: 'Number of items', type: 'number', required: true, min: 1, validate: function (v) { return !isInt(v) || num(v) < 1 || num(v) > 200 ? 'Enter a whole number from 1 to 200.' : ''; } },
            { name: 'units', label: 'Units ordered', type: 'number', required: true, min: 1, validate: function (v) { return !isInt(v) || num(v) < 1 ? 'Enter a whole number of at least 1.' : ''; } },
            { name: 'total', label: 'Total value (Rs)', type: 'number', required: true, min: 1, validate: function (v) { return !(num(v) > 0) ? 'Total must be greater than 0.' : ''; } },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Received', 'Review'].map(function (s) { return { value: s, label: s }; }) }
          ],
          onSubmit: function (v) {
            const p = { id: 'PO-2026-' + (db().counters.po++), supplierId: v.supplierId, items: num(v.items), units: num(v.units), total: num(v.total), receivedOn: U.isoOffset(0), status: v.status };
            db().purchases.unshift(p);
            Morrow.Audit.log('Purchase recorded', p.id); save();
            UI.toast(p.id + ' recorded'); refresh();
          }
        });
      }
    })
  };

  /* ---------------- Sales & returns ---------------- */
  const typeOf = function (s) { return s.voided ? 'Voided' : s.type; };
  Morrow.Views.sales = {
    title: 'Sales & returns',
    sub: 'Record sales and approved returns to keep stock quantities accurate.',
    render: R.create({
      addPerm: 'sales.add', addLabel: 'Record sale', searchPlaceholder: 'Search records',
      kpis: function () {
        const from = U.today().getTime(), to = from + U.DAY_MS, week = from - 6 * U.DAY_MS;
        const today = db().sales.filter(function (s) { return s.ts >= from && s.ts < to && !s.voided; });
        const sold = today.filter(function (s) { return s.type === 'Sale'; });
        return [
          { label: 'Sales today', value: U.money(I.salesBetween(from, to)), count: I.salesBetween(from, to), fmt: 'money', foot: today.length + ' recorded transactions', tone: 'sage' },
          { label: 'Units sold', value: U.num(sold.reduce(function (s, x) { return s + x.qty; }, 0)), count: sold.reduce(function (s, x) { return s + x.qty; }, 0), foot: 'Across ' + sold.length + ' line items', tone: 'blue' },
          { label: 'Returns this week', value: String(db().sales.filter(function (s) { return s.type === 'Return' && s.ts >= week && !s.voided; }).length), foot: 'Review return reasons', tone: 'gold' },
          { label: 'Voided records', value: String(db().sales.filter(function (s) { return s.voided; }).length), foot: 'Audit trail retained', tone: 'terracotta' }
        ];
      },
      filters: [{ label: 'All records' }, { label: 'Sales', test: function (s) { return typeOf(s) === 'Sale'; } }, { label: 'Returns', test: function (s) { return typeOf(s) === 'Return'; } }, { label: 'Voided', test: function (s) { return s.voided; } }],
      rows: function () { return db().sales; },
      searchText: function (s) { return s.id + ' ' + I.medLabel(I.medById(s.medId)) + ' ' + s.staff + ' ' + typeOf(s); },
      columns: [
        { label: 'Transaction', cell: function (s) { return esc(s.id); } },
        { label: 'Medicine', cell: function (s) { return esc(I.medLabel(I.medById(s.medId))); } },
        { label: 'Quantity', cell: function (s) { return s.qty; } },
        { label: 'Net amount', cell: function (s) { return U.money(s.net); } },
        { label: 'Staff', cell: function (s) { return esc(s.staff); } },
        { label: 'Type', cell: function (s) { return s.voided ? toneClass('terracotta', 'Voided') : s.type === 'Return' ? toneClass('gold', 'Return') : 'Sale'; } }
      ],
      actions: [
        { label: 'Void', perm: 'delete', show: function (s) { return !s.voided && s.type === 'Sale' && U.today().getTime() - s.ts < 7 * U.DAY_MS; },
          run: function (s, refresh) {
            UI.confirmBox('Void ' + s.id + '?', 'The ' + s.qty + ' units go back into stock and the record stays in the audit trail.', 'Void sale', function () {
              const batches = I.saleableBatches(s.medId).sort(function (a, b) { return a.expiry.localeCompare(b.expiry); });
              if (batches.length) batches[0].qty += s.qty;
              s.voided = true; Morrow.Audit.log('Sale voided', s.id); save(); UI.toast(s.id + ' voided'); refresh();
            });
          } }
      ],
      openAdd: function (refresh) {
        UI.formModal({
          title: 'Record sale', sub: 'Sales take stock from the batch that expires first.', submitLabel: 'Save',
          fields: [
            { name: 'medId', label: 'Medicine', type: 'select', options: db().medicines.filter(function (m) { return I.stockOf(m.id) > 0; }).map(function (m) { return { value: m.id, label: I.medLabel(m) + ' — ' + I.stockOf(m.id) + ' in stock' }; }) },
            { name: 'qty', label: 'Quantity', type: 'number', required: true, min: 1, validate: function (v) { return !isInt(v) || num(v) < 1 ? 'Quantity must be a whole number of at least 1.' : ''; } },
            { name: 'type', label: 'Type', type: 'select', options: [{ value: 'Sale', label: 'Sale' }, { value: 'Return', label: 'Return' }] }
          ],
          onSubmit: function (v) {
            const res = I.recordSale(v.medId, num(v.qty), v.type);
            if (!res.ok) return res.error;
            save(); UI.toast(res.record.id + ' recorded · ' + U.money(res.record.net)); refresh();
          }
        });
      }
    })
  };

  /* ---------------- Suppliers ---------------- */
  Morrow.Views.suppliers = {
    title: 'Suppliers',
    sub: 'Maintain supplier contacts and delivery-time information for planning.',
    render: R.create({
      addPerm: 'suppliers.add', addLabel: 'Add supplier', searchPlaceholder: 'Search records',
      kpis: function () {
        const s = db().suppliers, active = s.filter(function (x) { return x.status === 'Active'; });
        const avg = s.length ? s.reduce(function (a, x) { return a + x.leadDays; }, 0) / s.length : 0;
        return [
          { label: 'Active suppliers', value: String(active.length), count: active.length, foot: 'Approved supplier records', tone: 'sage' },
          { label: 'Typical lead time', value: avg.toFixed(1) + ' days', foot: 'Based on recorded receipts', tone: 'blue' },
          { label: 'Deliveries pending', value: String(db().purchases.filter(function (p) { return p.status === 'Pending'; }).length), foot: 'Expected incoming stock', tone: 'gold' },
          { label: 'Needs verification', value: String(s.filter(function (x) { return x.status === 'Review'; }).length), foot: 'Review contact details', tone: 'terracotta' }
        ];
      },
      filters: [{ label: 'All records' }, { label: 'Active', test: function (s) { return s.status === 'Active'; } }, { label: 'Needs review', test: function (s) { return s.status === 'Review'; } }],
      rows: function () { return db().suppliers; },
      searchText: function (s) { return [s.name, s.contact, s.phone, s.status].join(' '); },
      columns: [
        { label: 'Supplier', cell: function (s) { return esc(s.name); } },
        { label: 'Contact person', cell: function (s) { return esc(s.contact); } },
        { label: 'Phone', cell: function (s) { return esc(s.phone); } },
        { label: 'Lead time', cell: function (s) { return esc(s.leadText); } },
        { label: 'Linked purchases', cell: function (s) { return db().purchases.filter(function (p) { return p.supplierId === s.id; }).length; } },
        { label: 'Status', cell: function (s) { return s.status === 'Review' ? toneClass('gold', 'Review') : 'Active'; } }
      ],
      actions: [
        { label: 'Verify', perm: 'suppliers.add', show: function (s) { return s.status === 'Review'; },
          run: function (s, refresh) { s.status = 'Active'; Morrow.Audit.log('Supplier updated', s.name); save(); UI.toast(s.name + ' verified'); refresh(); } },
        { label: 'Remove', perm: 'delete',
          run: function (s, refresh) {
            const linked = db().batches.some(function (b) { return b.supplierId === s.id; }) || db().purchases.some(function (p) { return p.supplierId === s.id; });
            if (linked) { UI.toast(s.name + ' has linked batches or purchases and cannot be removed.', { type: 'error' }); return; }
            R.removeWithUndo('suppliers', s, s.name, 'Supplier removed', refresh);
          } }
      ],
      openAdd: function (refresh) {
        UI.formModal({
          title: 'Add supplier', sub: 'Lead time feeds directly into the demand forecast.', submitLabel: 'Add supplier',
          fields: [
            { name: 'name', label: 'Supplier name', required: true, validate: function (v) { return v.length < 3 ? 'Name must be at least 3 characters.' : ''; } },
            { name: 'contact', label: 'Contact person', required: true },
            { name: 'phone', label: 'Phone', type: 'tel', required: true, placeholder: '0300 123 4567', validate: function (v) { return !/^0\d{3}[\s-]?\d{7}$/.test(v) ? 'Use an 11-digit Pakistani number, e.g. 0300 1234567.' : ''; } },
            { name: 'lead', label: 'Lead time (days)', type: 'number', required: true, min: 1, max: 30, validate: function (v) { return !(num(v) >= 1 && num(v) <= 30) ? 'Lead time must be between 1 and 30 days.' : ''; } }
          ],
          onSubmit: function (v) {
            if (db().suppliers.some(function (s) { return s.name.toLowerCase() === v.name.toLowerCase(); })) return 'A supplier with this name already exists.';
            db().suppliers.push({ id: 's' + (db().counters.sup++), name: v.name, contact: v.contact, phone: v.phone, leadDays: num(v.lead), leadText: num(v.lead) + (num(v.lead) === 1 ? ' day' : ' days'), status: 'Review' });
            Morrow.Audit.log('Supplier created', v.name); save();
            UI.toast(v.name + ' added — pending verification'); refresh();
          }
        });
      }
    })
  };
})();
