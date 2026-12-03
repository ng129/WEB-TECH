/* dashboard.js */
(function () {
  'use strict';
  var h = UI.h, p = UI.init('dashboard', 'Dashboard');
  if (!p) return;
  var app = document.getElementById('app');

  function alertGroup(title, list, cls) {
    var box = h('div', { class: 'alert ' + cls }, h('div', { text: title + ' (' + list.length + ')' }));
    list.forEach(function (t) { box.appendChild(h('div', { class: 'small', text: '• ' + t.title + ' — ' + GP.memberName(t.assigneeId) + ' · ' + UI.fmtDate(t.deadline) })); });
    return box;
  }

  function render() {
    UI.clear(app);
    var ts = GP.tasks(p.id), ms = GP.members(p.id);
    var cnt = function (s) { return ts.filter(function (t) { return t.status === s; }).length; };
    var done = cnt('Completed'), prog = cnt('In Progress'), pend = cnt('Pending');
    var pct = ts.length ? Math.round(done / ts.length * 100) : 0;
    var open = ts.filter(function (t) { return t.status !== 'Completed'; });
    var du = function (t) { return UI.daysUntil(t.deadline); };
    var overdue = open.filter(function (t) { return du(t) < 0; });
    var today = open.filter(function (t) { return du(t) === 0; });
    var soon = open.filter(function (t) { return du(t) >= 1 && du(t) <= 3; });
    var upcoming = open.filter(function (t) { return du(t) >= 0; }).sort(function (a, b) { return a.deadline < b.deadline ? -1 : 1; }).slice(0, 6);
    var w = UI.workload(p.id), pd = UI.projectDeadlineInfo(p);

    app.appendChild(h('div', { class: 'page-head' }, h('div', {}, h('h2', { text: p.name }), h('p', { text: p.description || 'No description.' })),
      h('a', { class: 'btn primary', href: 'tasks.html', text: 'Manage tasks' })));

    app.appendChild(h('div', { class: 'grid g-stats' },
      UI.stat('Total tasks', ts.length), UI.stat('Completed', done, 'ok'), UI.stat('In progress', prog), UI.stat('Pending', pend),
      UI.stat('Overdue', overdue.length, overdue.length ? 'bad' : 'ok'), UI.stat('Unassigned', w.unassigned.length, w.unassigned.length ? 'warn' : 'ok')));

    var progressCard = h('div', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', { text: 'Project progress' }), UI.badge(pd.label, pd.cls)),
      h('div', { class: 'stat-val', text: pct + '%' }), UI.progress(pct, pct === 100 ? 'ok' : ''),
      h('p', { class: 'muted small', text: done + ' of ' + ts.length + ' tasks completed · ' + UI.fmtDate(p.start) + ' → ' + UI.fmtDate(p.deadline) }));

    var alerts = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', { text: 'Deadline alerts' })));
    if (pd.cls !== 'ok') alerts.appendChild(h('div', { class: 'alert ' + pd.cls, text: pd.label + ' (' + UI.fmtDate(p.deadline) + ')' }));
    if (overdue.length) alerts.appendChild(alertGroup('Overdue tasks', overdue, 'bad'));
    if (today.length) alerts.appendChild(alertGroup('Due today', today, 'warn'));
    if (soon.length) alerts.appendChild(alertGroup('Due within 3 days', soon, 'warn'));
    if (!overdue.length && !today.length && !soon.length) alerts.appendChild(h('div', { class: 'alert ok', text: 'No urgent deadlines. Everything is on track.' }));

    var up = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', { text: 'Upcoming deadlines' })));
    if (!upcoming.length) up.appendChild(h('p', { class: 'muted', text: 'No upcoming task deadlines.' }));
    upcoming.forEach(function (t) {
      var d = UI.deadlineInfo(t);
      up.appendChild(h('div', { class: 'dl' }, h('div', { class: 'grow' }, h('strong', { text: t.title }), h('div', { class: 'muted small', text: GP.memberName(t.assigneeId) + ' · ' + UI.fmtDate(t.deadline) })), UI.badge(d.label, d.cls)));
    });

    var wl = h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', { text: 'Workload summary' }), h('a', { class: 'btn small', href: 'workload.html', text: 'Open analyzer' })));
    if (!ms.length) wl.appendChild(h('p', { class: 'muted', text: 'No team members yet. Add members to see workload.' }));
    else {
      wl.appendChild(h('p', { class: 'muted small', text: 'Total assigned: ' + UI.hrs(w.total) + ' · Team average: ' + UI.hrs(w.avg) }));
      var max = Math.max.apply(null, w.per.map(function (x) { return x.hours; }).concat([w.thr, 1])) * 1.05;
      w.per.forEach(function (x) {
        wl.appendChild(h('div', { class: 'chart-row' }, h('div', { class: 'chart-name', text: x.member.name }),
          h('div', { class: 'track' }, h('div', { class: 'bar ' + x.status, style: 'width:' + (x.hours / max * 100) + '%' })), h('div', { text: UI.hrs(x.hours) })));
      });
      var hi = w.per.filter(function (x) { return x.status === 'high'; });
      if (hi.length) wl.appendChild(h('div', { class: 'alert bad', text: 'Imbalance: ' + hi.map(function (x) { return x.member.name; }).join(', ') + ' above 150% of average.' }));
    }

    app.appendChild(h('div', { class: 'grid g-2', style: 'margin-top:16px' }, progressCard, alerts, up, wl));
    app.appendChild(h('div', { style: 'margin-top:16px' }, UI.unassignedPanel(p.id, render)));
  }
  render();
})();
