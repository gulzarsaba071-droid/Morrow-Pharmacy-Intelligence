/* ==========================================================
   router.js — sidebar navigation and hash-based page routing
   (#/dashboard, #/stock …). Pages are registered in Morrow.Views.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Router = (function () {
  const UI = Morrow.UI;
  const NAV = [
    { key: 'dashboard', label: 'Overview', icon: 'overview' },
    { key: 'medicines', label: 'Medicines', icon: 'medicines' },
    { key: 'stock', label: 'Stock & batches', icon: 'stock' },
    { key: 'purchases', label: 'Purchases', icon: 'purchases' },
    { key: 'sales', label: 'Sales & returns', icon: 'sales' },
    { key: 'suppliers', label: 'Suppliers', icon: 'suppliers' },
    { key: 'forecasting', label: 'Forecasting', icon: 'forecasting' },
    { key: 'expiry', label: 'Expiry watch', icon: 'expiry' },
    { key: 'reports', label: 'Reports', icon: 'reports' },
    { key: 'team', label: 'Team & audit', icon: 'team' }
  ];
  let currentKey = 'dashboard';

  function renderNav() {
    const nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (n) {
      return '<button class="nav-item" data-key="' + n.key + '">' + UI.icon(n.icon) + '<span>' + n.label + '</span></button>';
    }).join('');
    document.getElementById('nav-settings').innerHTML = '<button class="nav-item" data-key="settings">' + UI.icon('settings') + '<span>Settings</span></button>';
    document.querySelector('.sidebar').addEventListener('click', function (e) {
      const item = e.target.closest('.nav-item');
      if (item) go(item.dataset.key);
    });
  }

  function go(key) {
    if (window.location.hash !== '#/' + key) window.location.hash = '#/' + key;
    else render();
  }

  /** Draw the page for the current hash. */
  function render() {
    const key = (window.location.hash.replace('#/', '') || 'dashboard');
    currentKey = Morrow.Views[key] ? key : 'dashboard';
    const view = Morrow.Views[currentKey];

    document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.toggle('active', n.dataset.key === currentKey); });
    const title = typeof view.title === 'function' ? view.title() : view.title;
    document.getElementById('page-title').textContent = title;
    document.title = title + ' · Morrow';

    const root = document.getElementById('view');
    root.innerHTML = '<p class="page-sub"></p><div id="page-body"></div>';
    root.querySelector('.page-sub').textContent = view.sub;
    const bodyEl = root.querySelector('#page-body');
    // Clone-replace so each render starts with fresh listeners
    view.render(bodyEl);
    UI.animateCounts(bodyEl);
    root.style.animation = 'none'; void root.offsetWidth; root.style.animation = '';
    document.getElementById('app').classList.remove('nav-open');
    window.scrollTo(0, 0);
  }

  /** Re-render the current page (used after a record changes). */
  function refresh() {
    const y = window.scrollY;
    const body = document.getElementById('page-body');
    const view = Morrow.Views[currentKey];
    body.innerHTML = '';
    const clone = body.cloneNode(false);
    body.parentNode.replaceChild(clone, body);
    view.render(clone);
    window.scrollTo(0, y);
  }

  function start() {
    renderNav();
    window.addEventListener('hashchange', render);
    render();
  }

  return { start: start, go: go, refresh: refresh, NAV: NAV, current: function () { return currentKey; } };
})();
