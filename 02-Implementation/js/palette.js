/* ==========================================================
   palette.js — UNIQUE FEATURE: command palette (Ctrl + K).
   Jump to any page, or search medicines, batches and suppliers
   from anywhere in the app. Fully keyboard-driven.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Palette = (function () {
  const I = Morrow.Inventory, UI = Morrow.UI, esc = Morrow.Util.escapeHTML;
  let open = null;

  /** Everything that can be searched, built fresh on each open. */
  function items() {
    const list = [];
    Morrow.Router.NAV.concat([{ key: 'settings', label: 'Settings', icon: 'settings' }]).forEach(function (n) {
      if (n.key === 'team' && !Morrow.Auth.can('team.view')) return;
      list.push({ group: 'GO TO', icon: n.icon, label: n.label, hint: 'Page', run: function () { Morrow.Router.go(n.key); } });
    });
    Morrow.db.medicines.forEach(function (m) {
      list.push({ group: 'MEDICINES', icon: 'medicines', label: I.medLabel(m), hint: I.stockOf(m.id) + ' in stock', run: function () { Morrow.Router.go('medicines'); } });
    });
    Morrow.db.batches.forEach(function (b) {
      list.push({ group: 'BATCHES', icon: 'stock', label: b.code + ' · ' + I.medById(b.medId).name, hint: I.batchState(b).label, run: function () { Morrow.Router.go('stock'); } });
    });
    Morrow.db.suppliers.forEach(function (s) {
      list.push({ group: 'SUPPLIERS', icon: 'suppliers', label: s.name, hint: s.leadText, run: function () { Morrow.Router.go('suppliers'); } });
    });
    list.push({ group: 'ACTIONS', icon: 'sales', label: 'Sign out', hint: 'Action', run: Morrow.Auth.logout });
    return list;
  }

  function show() {
    if (open) return;
    const all = items();
    let active = 0, matches = all;

    const back = document.createElement('div');
    back.className = 'palette-backdrop';
    back.innerHTML = '<div class="palette" role="dialog" aria-label="Command palette"><div class="palette-input">' + UI.icon('search') +
      '<input type="text" placeholder="Search pages, medicines, batches, suppliers…" aria-label="Command palette search"></div>' +
      '<div class="palette-list"></div><div class="palette-foot"><span>↑ ↓ navigate</span><span>↵ open</span><span>Esc close</span></div></div>';
    document.body.appendChild(back);
    const input = back.querySelector('input'), listEl = back.querySelector('.palette-list');
    open = back;
    input.focus();

    function draw() {
      let last = '';
      listEl.innerHTML = matches.length ? matches.slice(0, 40).map(function (it, i) {
        const head = it.group !== last ? '<div class="palette-group">' + it.group + '</div>' : '';
        last = it.group;
        return head + '<button class="palette-item' + (i === active ? ' active' : '') + '" data-i="' + i + '"><span class="p-ico">' + UI.icon(it.icon) + '</span>' + esc(it.label) + '<small>' + esc(it.hint) + '</small></button>';
      }).join('') : '<p class="empty">Nothing found.</p>';
      const a = listEl.querySelector('.active');
      if (a) a.scrollIntoView({ block: 'nearest' });
    }
    function close() { document.removeEventListener('keydown', onKey, true); back.remove(); open = null; }
    function choose(i) { const it = matches[i]; if (!it) return; close(); it.run(); }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, Math.min(matches.length, 40) - 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
    }
    document.addEventListener('keydown', onKey, true);
    input.addEventListener('input', function () {
      const q = input.value.trim().toLowerCase();
      matches = q ? all.filter(function (it) { return (it.label + ' ' + it.group).toLowerCase().indexOf(q) !== -1; }) : all;
      active = 0; draw();
    });
    listEl.addEventListener('click', function (e) { const b = e.target.closest('.palette-item'); if (b) choose(Number(b.dataset.i)); });
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    draw();
  }

  function init() {
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
      else if (e.key === '?' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector('.modal-backdrop')) { e.preventDefault(); help(); }
    });
  }

  /** Shortcut cheat-sheet dialog (also opened by the ? button). */
  function help() {
    const body = document.createElement('div');
    body.innerHTML = '<div class="kbd-row"><span>Command palette</span><span><kbd>Ctrl</kbd> + <kbd>K</kbd></span></div>' +
      '<div class="kbd-row"><span>Show this help</span><kbd>?</kbd></div><div class="kbd-row"><span>Close dialog</span><kbd>Esc</kbd></div>' +
      '<div class="modal-actions grid-gap-top"><button class="btn btn-primary" data-ok>Got it</button></div>';
    const m = UI.modal({ title: 'Quick help', sub: 'Morrow is keyboard friendly.', body: body });
    body.querySelector('[data-ok]').addEventListener('click', m.close);
  }

  return { init: init, show: show, help: help };
})();
