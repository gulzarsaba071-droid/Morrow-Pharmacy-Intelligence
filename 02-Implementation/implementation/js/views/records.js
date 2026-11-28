/* ==========================================================
   views/records.js — one reusable "records" page engine used by
   Medicines, Stock & batches, Purchases, Sales and Suppliers.
   Each page only supplies a config: KPIs, columns, rows, forms.
   ========================================================== */
window.Morrow = window.Morrow || {};
Morrow.Views = Morrow.Views || {};

Morrow.RecordsView = (function () {
  const U = Morrow.Util, I = Morrow.Inventory, UI = Morrow.UI, esc = U.escapeHTML;
  const PAGE_SIZE = 6;

  /** Build a render(container) function from a page config. */
  function create(cfg) {
    return function render(body) {
      const state = { page: 0, query: '', filter: 0 };
      const can = Morrow.Auth.can;

      body.innerHTML = UI.kpiGrid(cfg.kpis()) +
        '<section class="card grid-gap-top" id="records-card">' +
          '<div class="toolbar">' +
            '<div class="grow"><h2 class="card-title">' + esc(cfg.cardTitle || 'Records') + '</h2>' +
            '<p class="card-sub">' + esc(cfg.cardSub || 'Review and update the information recorded in your workspace') + '</p></div>' +
            '<select class="filter-select" aria-label="Filter records">' +
              cfg.filters.map(function (f, i) { return '<option value="' + i + '">' + esc(f.label) + '</option>'; }).join('') +
            '</select>' +
            '<label class="search"><svg viewBox="0 0 24 24">' + '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>' +
              '<input type="search" placeholder="' + esc(cfg.searchPlaceholder || 'Search records') + '" aria-label="Search records"></label>' +
            (can(cfg.addPerm) ? '<button class="btn btn-primary" data-add>' + esc(cfg.addLabel) + '</button>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead></thead><tbody></tbody></table></div>' +
          '<div class="table-foot"><span>Showing sample records · Use filters to narrow the list</span>' +
            '<span class="pager"><span data-range></span><button data-prev aria-label="Previous page">‹</button><button data-next aria-label="Next page">›</button></span></div>' +
        '</section><p class="footnote">DEMO DATA · NOT LIVE PHARMACY RECORDS</p>';

      const thead = body.querySelector('thead'), tbody = body.querySelector('tbody');
      const rangeEl = body.querySelector('[data-range]');
      const prev = body.querySelector('[data-prev]'), next = body.querySelector('[data-next]');
      const actions = (cfg.actions || []).filter(function (a) { return can(a.perm); });

      thead.innerHTML = '<tr>' + cfg.columns.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('') + (actions.length ? '<th></th>' : '') + '</tr>';

      /** Rows after the filter dropdown and the search box are applied. */
      function visibleRows() {
        const q = state.query.toLowerCase();
        const test = cfg.filters[state.filter].test;
        return cfg.rows().filter(function (r) {
          return (!test || test(r)) && (!q || cfg.searchText(r).toLowerCase().indexOf(q) !== -1);
        });
      }

      function draw() {
        const rows = visibleRows();
        const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
        if (state.page >= pages) state.page = pages - 1;
        const start = state.page * PAGE_SIZE;
        const slice = rows.slice(start, start + PAGE_SIZE);

        tbody.innerHTML = slice.length ? slice.map(function (r, i) {
          return '<tr>' + cfg.columns.map(function (c) { return '<td>' + c.cell(r) + '</td>'; }).join('') +
            (actions.length ? '<td>' + actions.map(function (a) {
              return (!a.show || a.show(r)) ? '<button class="row-action" data-act="' + actions.indexOf(a) + '" data-row="' + i + '">' + esc(a.label) + '</button>' : '';
            }).join('') + '</td>' : '') + '</tr>';
        }).join('') : '<tr><td class="empty" colspan="' + (cfg.columns.length + 1) + '">No records match your search.</td></tr>';

        rangeEl.textContent = rows.length ? (start + 1) + '–' + (start + slice.length) + ' of ' + U.num(rows.length) : '0 of 0';
        prev.disabled = state.page === 0;
        next.disabled = state.page >= pages - 1;
        body._slice = slice;
      }

      function refreshAll() { Morrow.Router.refresh(); }

      body.querySelector('.filter-select').addEventListener('change', function (e) { state.filter = Number(e.target.value); state.page = 0; draw(); });
      body.querySelector('.search input').addEventListener('input', function (e) { state.query = e.target.value; state.page = 0; draw(); });
      prev.addEventListener('click', function () { state.page--; draw(); });
      next.addEventListener('click', function () { state.page++; draw(); });
      tbody.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = actions[Number(btn.dataset.act)];
        act.run(body._slice[Number(btn.dataset.row)], refreshAll);
      });
      const addBtn = body.querySelector('[data-add]');
      if (addBtn) addBtn.addEventListener('click', function () { cfg.openAdd(refreshAll); });

      draw();
    };
  }

  /** Remove a record from an array with an Undo toast. */
  function removeWithUndo(arrayName, row, label, auditAction, refresh) {
    const list = Morrow.db[arrayName];
    const index = list.indexOf(row);
    if (index === -1) return;
    list.splice(index, 1);
    Morrow.Audit.log(auditAction, label);
    Morrow.Storage.save(Morrow.db);
    refresh();
    UI.toast(label + ' removed', {
      actionLabel: 'Undo',
      onAction: function () {
        list.splice(index, 0, row);
        Morrow.Audit.log('Removal undone', label);
        Morrow.Storage.save(Morrow.db);
        refresh();
      }
    });
  }

  return { create: create, removeWithUndo: removeWithUndo };
})();
