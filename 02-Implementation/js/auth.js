/* ==========================================================
   auth.js — login, logout and role-based access control.
   Sessions live in sessionStorage; users live in the database.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Auth = (function () {
  /** What each access level may do. '*' means everything. */
  const PERMISSIONS = {
    owner: ['*'],
    manager: ['*'],
    staff: ['sales.add', 'batches.add', 'medicines.add']
  };

  /**
   * Check credentials. Returns { ok, user?, error? }.
   * Empty fields, unknown email, wrong password and disabled
   * accounts each give a different message.
   */
  function login(email, password) {
    email = (email || '').trim().toLowerCase();
    if (!email || !password) return { ok: false, error: 'Please enter your email address and password.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };

    const db = Morrow.Storage.load();
    const user = db.users.find(function (u) { return u.email === email; });
    if (!user) return { ok: false, error: 'No account found for this email.' };
    if (user.password !== password) return { ok: false, error: 'Incorrect password. Please try again.' };
    if (user.status !== 'Active') return { ok: false, error: 'This account is inactive. Contact your manager.' };

    Morrow.Storage.setSession({ userId: user.id, at: Date.now() });
    return { ok: true, user: user };
  }

  function logout() {
    Morrow.Storage.clearSession();
    window.location.href = 'index.html';
  }

  /** The signed-in user object (or null). */
  function current() {
    const session = Morrow.Storage.getSession();
    if (!session || !Morrow.db) return null;
    return Morrow.db.users.find(function (u) { return u.id === session.userId; }) || null;
  }

  /** True when the signed-in user may perform the action. */
  function can(action) {
    const user = current();
    if (!user) return false;
    const list = PERMISSIONS[user.access] || [];
    return list.indexOf('*') !== -1 || list.indexOf(action) !== -1;
  }

  /** Redirect to the login page when there is no session. */
  function requireLogin() {
    if (!Morrow.Storage.getSession()) {
      window.location.replace('index.html');
      return false;
    }
    return true;
  }

  return { login: login, logout: logout, current: current, can: can, requireLogin: requireLogin };
})();
