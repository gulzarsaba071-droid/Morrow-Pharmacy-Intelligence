/* views/team.js — team, roles and audit trail (owner / manager only) */
(function () {
  const U = Morrow.Util, UI = Morrow.UI, esc = U.escapeHTML;

  Morrow.Views.team = {
    title: 'Team & audit trail',
    sub: 'Manage role-based access and review important inventory actions.',
    render: function (body) {
      if (!Morrow.Auth.can('team.view')) {
        body.innerHTML = '<section class="card restricted"><h2>Access restricted</h2><p>Your role (' + esc(Morrow.Auth.current().role) + ') cannot open Team & audit. Ask a manager or owner.</p></section>';
        return;
      }
      const db = Morrow.db;
      const todayStart = U.today().getTime();
      const actionsToday = db.audit.filter(function (a) { return a.ts >= todayStart; }).length;
      const roles = {}; db.users.forEach(function (u) { roles[u.access] = 1; });

      body.innerHTML = UI.kpiGrid([
        { label: 'Active users', value: String(db.users.filter(function (u) { return u.status === 'Active'; }).length), count: db.users.length, foot: 'Across ' + Object.keys(roles).length + ' access roles', tone: 'sage' },
        { label: 'Actions today', value: String(actionsToday), count: actionsToday, foot: 'Recorded in audit history', tone: 'blue' },
        { label: 'Pending reviews', value: String(db.suppliers.filter(function (s) { return s.status === 'Review'; }).length + db.medicines.filter(function (m) { return m.status === 'Review'; }).length), foot: 'Require manager attention', tone: 'terracotta' },
        { label: 'Access roles', value: '3', foot: 'Owner · Manager · Staff', tone: 'gold' }
      ]) +
      '<section class="grid grid-main"><article class="card"><div class="toolbar"><div class="grow"><h2 class="card-title">Team members</h2><p class="card-sub">Access is assigned according to work responsibilities</p></div>' +
        (Morrow.Auth.can('team.invite') ? '<button class="btn btn-primary" data-invite>Invite team member</button>' : '') + '</div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead><tbody>' +
        db.users.map(function (u) { return '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.role) + '</td><td>' + (u.status === 'Active' ? 'Active' : '<span class="text-gold">' + esc(u.status) + '</span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div></article>' +
        '<article class="card"><h2 class="card-title">Recent audit activity</h2><p class="card-sub">Important changes are retained for accountability</p>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Action</th><th>User</th><th>Record</th><th>Time</th></tr></thead><tbody>' +
        db.audit.slice(0, 8).map(function (a) { return '<tr><td>' + esc(a.action) + '</td><td>' + esc(a.user) + '</td><td>' + esc(a.record) + '</td><td>' + U.fmtRelative(a.ts) + '</td></tr>'; }).join('') +
        '</tbody></table></div></article></section><p class="footnote">DEMO DATA · NOT LIVE PHARMACY RECORDS</p>';

      const inv = body.querySelector('[data-invite]');
      if (inv) inv.addEventListener('click', function () {
        UI.formModal({
          title: 'Invite team member', sub: 'New members can sign in with the default demo password.', submitLabel: 'Send invite',
          fields: [
            { name: 'name', label: 'Full name', required: true, validate: function (v) { return v.length < 3 ? 'Name must be at least 3 characters.' : ''; } },
            { name: 'email', label: 'Email address', type: 'email', required: true, validate: function (v) { return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Enter a valid email address.' : ''; } },
            { name: 'role', label: 'Role', type: 'select', options: [{ value: 'Sales staff|staff', label: 'Sales staff' }, { value: 'Inventory staff|staff', label: 'Inventory staff' }, { value: 'Manager|manager', label: 'Manager' }] }
          ],
          onSubmit: function (v) {
            if (db.users.some(function (u) { return u.email === v.email.toLowerCase(); })) return 'This email is already registered.';
            const r = v.role.split('|');
            db.users.push({ id: U.uid('u'), name: v.name, email: v.email.toLowerCase(), password: 'morrow123', role: r[0], access: r[1], status: 'Active' });
            Morrow.Audit.log('Role changed', v.name + ' → ' + r[0]); Morrow.Storage.save(db);
            UI.toast(v.name + ' added as ' + r[0]); Morrow.Router.refresh();
          }
        });
      });
    }
  };
})();
