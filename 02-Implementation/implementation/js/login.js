/* ==========================================================
   login.js — logic for the sign-in page (index.html)
   ========================================================== */
(function () {
  Morrow.Storage.load();                       // make sure demo users exist
  if (Morrow.Storage.getSession()) { window.location.replace('app.html'); return; }

  const form = document.getElementById('login-form');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const error = document.getElementById('login-error');
  const button = document.getElementById('login-btn');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const result = Morrow.Auth.login(email.value, password.value);
    if (!result.ok) {
      error.textContent = result.error;
      button.classList.remove('shake'); void button.offsetWidth; button.classList.add('shake');
      return;
    }
    button.textContent = 'Signing in…';
    button.disabled = true;
    window.location.href = 'app.html';
  });

  // One-click demo account (used for presentations)
  document.getElementById('demo-fill').addEventListener('click', function () {
    email.value = 'saba@pharmacy.com';
    password.value = 'morrow123';
    error.textContent = '';
    button.focus();
  });

  document.getElementById('forgot').addEventListener('click', function () {
    const body = document.createElement('div');
    body.innerHTML = '<p class="modal-sub">Password resets are handled by your pharmacy owner. Ask them to update your account from Team &amp; audit.</p><div class="modal-actions"><button class="btn btn-primary" data-ok>Understood</button></div>';
    const m = Morrow.UI.modal({ title: 'Forgot password?', body: body });
    body.querySelector('[data-ok]').addEventListener('click', m.close);
  });
})();
