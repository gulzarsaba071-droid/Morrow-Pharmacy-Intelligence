/* ==========================================================
   audit.js — every important action is recorded with the
   signed-in user, so the Team & audit page is always real.
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Audit = (function () {
  /** Append an audit entry and persist the database. */
  function log(action, record) {
    const user = Morrow.Auth.current();
    Morrow.db.audit.unshift({
      id: Morrow.Util.uid('a'),
      action: action,
      user: user ? user.name : 'System',
      record: record,
      ts: Date.now()
    });
    Morrow.db.audit = Morrow.db.audit.slice(0, 200);   // keep the log a sensible size
    Morrow.Storage.save(Morrow.db);
  }

  /** Append a stock movement (shown on the dashboard). */
  function movement(activity, medicine, qty) {
    const user = Morrow.Auth.current();
    Morrow.db.movements.unshift({
      id: Morrow.Util.uid('mv'), activity: activity, medicine: medicine, qty: qty,
      user: user ? user.name : 'System', ts: Date.now()
    });
    Morrow.db.movements = Morrow.db.movements.slice(0, 50);
  }

  return { log: log, movement: movement };
})();
