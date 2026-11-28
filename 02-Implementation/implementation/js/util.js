/* ==========================================================
   util.js — date, money and small helper functions
   All app code lives under the global `Morrow` namespace so the
   project works by simply opening index.html (no build step).
   ========================================================== */
window.Morrow = window.Morrow || {};

Morrow.Util = (function () {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY_MS = 86400000;

  /** Midnight of today (local time). */
  function today() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /** ISO date string (YYYY-MM-DD) for today + offset days. */
  function isoOffset(offsetDays) {
    const d = today();
    d.setDate(d.getDate() + offsetDays);
    return toISO(d);
  }

  function toISO(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function parseISO(iso) {
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  /** Whole days from today until the ISO date (negative = already passed). */
  function daysUntil(iso) {
    return Math.round((parseISO(iso) - today()) / DAY_MS);
  }

  /** "04 Dec 2026" */
  function fmtDate(iso) {
    const d = parseISO(iso);
    return String(d.getDate()).padStart(2, '0') + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** "04 Dec" */
  function fmtDayMonth(d) {
    return String(d.getDate()).padStart(2, '0') + ' ' + MONTHS[d.getMonth()];
  }

  /** "10:42 AM" */
  function fmtClock(d) {
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return String(h).padStart(2, '0') + ':' + m + ' ' + suffix;
  }

  /** Today → clock time, yesterday → "Yesterday", older → "20 Nov". */
  function fmtRelative(ts) {
    const d = new Date(ts);
    const diff = Math.round((today() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY_MS);
    if (diff <= 0) return fmtClock(d);
    if (diff === 1) return 'Yesterday';
    return fmtDayMonth(d);
  }

  /** 842600 → "Rs 842,600" */
  function money(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-US');
  }

  /** 1280000 → "Rs 1.28m", 284000 → "Rs 284k" */
  function moneyCompact(n) {
    if (n >= 1000000) return 'Rs ' + (n / 1000000).toFixed(2) + 'm';
    if (n >= 1000) return 'Rs ' + Math.round(n / 1000) + 'k';
    return 'Rs ' + Math.round(n);
  }

  function num(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  /** Short initials from a full name ("Saba Rani" → "SR"). */
  function initials(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  }

  /** Small deterministic random generator so the seed data is stable. */
  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  return {
    DAY_MS: DAY_MS, today: today, isoOffset: isoOffset, toISO: toISO, parseISO: parseISO,
    daysUntil: daysUntil, fmtDate: fmtDate, fmtDayMonth: fmtDayMonth, fmtClock: fmtClock,
    fmtRelative: fmtRelative, money: money, moneyCompact: moneyCompact, num: num,
    initials: initials, seededRandom: seededRandom, escapeHTML: escapeHTML, uid: uid
  };
})();
