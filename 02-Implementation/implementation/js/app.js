/* ==========================================================
   app.js — entry point of the dashboard (app.html).
   Checks the session, loads data, wires the shell and starts routing.
   ========================================================== */
(function () {
  if (!Morrow.Auth.requireLogin()) return;

  Morrow.db = Morrow.Storage.load();
  const user = Morrow.Auth.current();
  if (!user) { Morrow.Storage.clearSession(); window.location.replace('index.html'); return; }

  const initials = Morrow.Util.initials(user.name);
  document.getElementById('side-initials').textContent = initials;
  document.getElementById('side-name').textContent = user.name;
  document.getElementById('side-role').textContent = user.role === 'Manager' ? 'Pharmacy manager' : user.role;
  document.getElementById('top-initials').textContent = initials;
  document.getElementById('menu-name').textContent = user.name;
  document.getElementById('menu-role').textContent = user.role + ' · ' + user.email;

  const app = document.getElementById('app');
  const menu = document.getElementById('user-menu');

  // Mobile sidebar
  document.getElementById('menu-btn').addEventListener('click', function () { app.classList.toggle('nav-open'); });
  document.getElementById('scrim').addEventListener('click', function () { app.classList.remove('nav-open'); });

  // User menu + help
  document.getElementById('avatar-btn').addEventListener('click', function (e) { e.stopPropagation(); menu.classList.toggle('hidden'); });
  document.addEventListener('click', function () { menu.classList.add('hidden'); });
  document.getElementById('side-user').addEventListener('click', function () { Morrow.Router.go('settings'); });
  document.getElementById('help-btn').addEventListener('click', Morrow.Palette.help);
  document.getElementById('logout-btn').addEventListener('click', Morrow.Auth.logout);
  document.getElementById('palette-btn').addEventListener('click', Morrow.Palette.show);

  Morrow.Palette.init();
  Morrow.Router.start();
})();
