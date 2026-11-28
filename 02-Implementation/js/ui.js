/* ==========================================================
   ui.js — Presentation helpers: icons, toasts, modals, forms,
   KPI cards, count-up animation and CSV download.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.UI = (function () {
  const U = Morrow.Util;
  const esc = U.escapeHTML;

  const ICONS = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    medicines: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    stock: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    purchases: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    sales: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    suppliers: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    forecasting: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    expiry: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    reports: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
  };

  /** SVG markup for a named icon. */
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- Toasts ---------- */
  function toast(message, opts) {
    opts = opts || {};
    let box = document.querySelector('.toasts');
    if (!box) {
      box = document.createElement('div');
      box.className = 'toasts';
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'toast' + (opts.type === 'error' ? ' error' : '');
    t.innerHTML = '<span>' + esc(message) + '</span>';
    const remove = function () { if (t.parentNode) t.parentNode.removeChild(t); };
    if (opts.actionLabel) {
      const b = document.createElement('button');
      b.textContent = opts.actionLabel;
      b.addEventListener('click', function () { remove(); if (opts.onAction) opts.onAction(); });
      t.appendChild(b);
    }
    box.appendChild(t);
    setTimeout(remove, opts.duration || 5000);
  }

  /* ---------- Modal ---------- */
  /**
   * Open a modal. `body` is a DOM node. Returns { close, root }.
   * Escape and a click on the backdrop both close it.
   */
  function modal(opts) {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const box = document.createElement('div');
    box.className = 'modal' + (opts.wide ? ' wide' : '');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<h2>' + esc(opts.title) + '</h2>' + (opts.sub ? '<p class="modal-sub">' + esc(opts.sub) + '</p>' : '<div class="grid-gap-top"></div>');
    box.appendChild(opts.body);
    back.appendChild(box);
    document.body.appendChild(back);

    function close() {
      document.removeEventListener('keydown', onKey);
      if (back.parentNode) back.parentNode.removeChild(back);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    return { close: close, root: box };
  }

  /**
   * Form modal. Each field: { name, label, type, options, required,
   * min, max, step, placeholder, hint, value, validate(value, all) }.
   * onSubmit(values) returns an error string to keep the form open.
   */
  function formModal(opts) {
    const form = document.createElement('form');
    form.noValidate = true;
    let html = '';
    opts.fields.forEach(function (f) {
      html += '<div class="field" data-field="' + f.name + '"><label for="f-' + f.name + '">' + esc(f.label) + '</label>';
      if (f.type === 'select') {
        html += '<select class="select" id="f-' + f.name + '" name="' + f.name + '">';
        f.options.forEach(function (o) {
          html += '<option value="' + esc(o.value) + '"' + (String(o.value) === String(f.value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
        });
        html += '</select>';
      } else {
        html += '<input class="input" id="f-' + f.name + '" name="' + f.name + '" type="' + (f.type || 'text') + '"' +
          (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
          (f.min !== undefined ? ' min="' + f.min + '"' : '') + (f.max !== undefined ? ' max="' + f.max + '"' : '') +
          (f.step ? ' step="' + f.step + '"' : '') + (f.value !== undefined ? ' value="' + esc(f.value) + '"' : '') + ' autocomplete="off">';
      }
      if (f.hint) html += '<div class="field-hint">' + esc(f.hint) + '</div>';
      html += '<div class="field-error" role="alert"></div></div>';
    });
    html += '<div class="field-error form-error" role="alert"></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-secondary" data-cancel>Cancel</button>' +
      '<button type="submit" class="btn btn-primary">' + esc(opts.submitLabel || 'Save') + '</button></div>';
    form.innerHTML = html;

    const m = modal({ title: opts.title, sub: opts.sub, body: form });
    form.querySelector('[data-cancel]').addEventListener('click', m.close);
    const first = form.querySelector('input, select');
    if (first) first.focus();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const values = {};
      let valid = true;
      opts.fields.forEach(function (f) {
        const wrap = form.querySelector('[data-field="' + f.name + '"]');
        const input = form.elements[f.name];
        const raw = input.value.trim();
        let msg = '';
        if (f.required && raw === '') msg = f.label + ' is required.';
        else if (f.validate && (raw !== '' || f.required)) msg = f.validate(raw, form) || '';
        wrap.classList.toggle('invalid', !!msg);
        wrap.querySelector('.field-error').textContent = msg;
        if (msg) valid = false;
        values[f.name] = raw;
      });
      if (!valid) return;
      const err = opts.onSubmit(values);
      if (err) { form.querySelector('.form-error').textContent = err; return; }
      m.close();
    });
    return m;
  }

  /** Simple confirmation dialog. */
  function confirmBox(title, text, confirmLabel, onConfirm) {
    const body = document.createElement('div');
    body.innerHTML = '<p class="modal-sub">' + esc(text) + '</p><div class="modal-actions"><button class="btn btn-secondary" data-no>Cancel</button><button class="btn btn-primary" data-yes>' + esc(confirmLabel) + '</button></div>';
    const m = modal({ title: title, body: body });
    body.querySelector('[data-no]').addEventListener('click', m.close);
    body.querySelector('[data-yes]').addEventListener('click', function () { m.close(); onConfirm(); });
  }

  /* ---------- KPI cards ---------- */
  /**
   * kpi: { label, value, foot, tone, count?, fmt?, suffix? }
   * When `count` is given the value animates from 0 (see animateCounts).
   */
  function kpiCard(k) {
    const countAttrs = k.count !== undefined ? ' data-count="' + k.count + '" data-fmt="' + (k.fmt || 'num') + '" data-suffix="' + esc(k.suffix || '') + '"' : '';
    return '<article class="card kpi"><div class="label">' + esc(k.label) + '</div>' +
      '<span class="dot tone-' + k.dotTone + '"></span>' +
      '<div class="value"' + countAttrs + '>' + esc(k.value) + '</div>' +
      '<div class="foot tone-' + k.tone + '">' + esc(k.foot) + '</div></article>';
  }

  function kpiGrid(list) {
    return '<section class="grid grid-4">' + list.map(function (k) {
      k.dotTone = k.dotTone || k.tone;
      return kpiCard(k);
    }).join('') + '</section>';
  }

  /** Animate every [data-count] element inside root from 0 to its value. */
  function animateCounts(root) {
    const fmts = { money: U.money, num: U.num, compact: U.moneyCompact };
    root.querySelectorAll('[data-count]').forEach(function (el) {
      const target = parseFloat(el.dataset.count);
      const fmt = fmts[el.dataset.fmt] || U.num;
      const suffix = el.dataset.suffix || '';
      const start = performance.now(), dur = 700;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(target) + suffix; return; }
      (function step(now) {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(start);
    });
  }

  /* ---------- Pills and CSV ---------- */
  function pill(label, tone) { return '<span class="pill pill-' + tone + '">' + esc(label) + '</span>'; }

  /** Download rows as a CSV file (cells are quoted and escaped). */
  function downloadCSV(filename, headers, rows) {
    const cell = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    const text = [headers].concat(rows).map(function (r) { return r.map(cell).join(','); }).join('\n');
    const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  return {
    icon: icon, toast: toast, modal: modal, formModal: formModal, confirmBox: confirmBox,
    kpiGrid: kpiGrid, animateCounts: animateCounts, pill: pill, downloadCSV: downloadCSV
  };
})();
