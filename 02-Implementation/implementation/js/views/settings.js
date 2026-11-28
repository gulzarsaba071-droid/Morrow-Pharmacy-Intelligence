/* views/settings.js — profile, data tools and keyboard shortcuts */
(function () {
  const U = Morrow.Util, UI = Morrow.UI, esc = U.escapeHTML;

  Morrow.Views.settings = {
    title: 'Settings',
    sub: 'Your profile, demo data tools and keyboard shortcuts.',
    render: function (body) {
      const user = Morrow.Auth.current();
      body.innerHTML = '<section class="two-col">' +
        '<article class="card"><h2 class="card-title">Your profile</h2><p class="card-sub">Signed in on this device</p>' +
          '<div class="stat-row"><div class="k">Name</div><div class="v">' + esc(user.name) + '</div></div>' +
          '<div class="stat-row"><div class="k">Email</div><div class="v">' + esc(user.email) + '</div></div>' +
          '<div class="stat-row"><div class="k">Role</div><div class="v">' + esc(user.role) + '</div></div></article>' +
        '<article class="card"><h2 class="card-title">Keyboard shortcuts</h2><p class="card-sub">Work without the mouse</p>' +
          '<div class="kbd-row"><span>Open command palette</span><span><kbd>Ctrl</kbd> + <kbd>K</kbd></span></div>' +
          '<div class="kbd-row"><span>Show shortcuts</span><span><kbd>?</kbd></span></div>' +
          '<div class="kbd-row"><span>Close dialog</span><kbd>Esc</kbd></div></article></section>' +
        '<section class="card grid-gap-top"><h2 class="card-title">Data tools</h2><p class="card-sub">All data is stored in this browser only (localStorage).</p>' +
          '<div class="mini-form grid-gap-top"><button class="btn btn-secondary" data-export>Export all data (JSON)</button>' +
          (Morrow.Auth.can('settings.reset') ? '<button class="btn btn-primary" data-reset>Reset demo data</button>' : '') + '</div></section>';

      body.querySelector('[data-export]').addEventListener('click', function () {
        const blob = new Blob([JSON.stringify(Morrow.db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'morrow-data.json';
        document.body.appendChild(a); a.click(); a.remove();
        UI.toast('Data exported');
      });
      const reset = body.querySelector('[data-reset]');
      if (reset) reset.addEventListener('click', function () {
        UI.confirmBox('Reset demo data?', 'All records you added will be replaced with the original demo data.', 'Reset', function () {
          Morrow.db = Morrow.Storage.reset(); UI.toast('Demo data restored'); Morrow.Router.refresh();
        });
      });
    }
  };
})();
