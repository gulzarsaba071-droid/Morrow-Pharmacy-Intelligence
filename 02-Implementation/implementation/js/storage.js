/* ==========================================================
   storage.js — Data tier. Wraps browser localStorage.
   The rest of the app never touches localStorage directly.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Storage = (function () {
  const DATA_KEY = 'morrow.data.v1';
  const SESSION_KEY = 'morrow.session.v1';

  /** Load the database; build and save the seed data on first run. */
  function load() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) return JSON.parse(raw);
    } catch (err) {
      console.warn('Morrow: could not read saved data, rebuilding seed.', err);
    }
    const seed = Morrow.Data.createSeed();
    save(seed);
    return seed;
  }

  function save(db) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn('Morrow: could not save data.', err);
    }
  }

  /** Remove everything and rebuild the demo data. */
  function reset() {
    localStorage.removeItem(DATA_KEY);
    const seed = Morrow.Data.createSeed();
    save(seed);
    return seed;
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch (err) {
      return null;
    }
  }
  function setSession(session) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
  function clearSession() { sessionStorage.removeItem(SESSION_KEY); }

  return { load: load, save: save, reset: reset, getSession: getSession, setSession: setSession, clearSession: clearSession };
})();
