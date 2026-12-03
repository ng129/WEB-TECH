/* workload.js - Workload Fairness Analyzer */
(function () {
  'use strict';
  var h = UI.h, p = UI.init('workload', 'Workload Fairness');
  if (!p) return;
  var app = document.getElementById('app');

  function render() {
    UI.clear(app);
    var ms = GP.members(p.id), w = UI.workload(p.id);
    app.appendChild(h('div', { class: 'page-head' }, h('div', {}, h('h2', { text: 'Workload fairness analyzer' }), h('p', { text: 'Compares estimated hours of assigned tasks per member.' }))));
    app.appendChild(h('div', { class: 'alert info', text: 'This tool measures estimated assigned workload, not actual contribution or effort.' }));
    if (!ms.length) { app.appendChild(UI.empty('No team members', 'Add members and assign tasks to analyze workload.', [h('a', { class: 'btn primary', href: 'team.html', text: 'Add members' })])); return; }

    app.appendChild(h('div', { class: 'grid g-stats' }, UI.stat('Total assigned hours', UI.hrs(w.total)), UI.stat('Average per member', UI.hrs(w.avg)),
      UI.stat('Imbalance threshold (150%)', UI.hrs(w.thr)), UI.stat('Unassigned tasks', w.unassigned.length, w.unassigned.length ? 'warn' : 'ok')));

    var chart = h('div', { class: 'card', style: 'margin-top:16px' }, h('div', { class: 'card-head' }, h('h2', { text: 'Workload comparison' })));
    if (w.total === 0) chart.appendChild(h('p', { class: 'muted', text: 'No tasks are assigned yet, so there is nothing to compare.' }));
    else {
      var max = Math.max.apply(null, w.per.map(function (x) { return x.hours; }).concat([w.thr])) * 1.08;
      w.per.forEach(function (x) {
        var track = h('div', { class: 'track' }, h('div', { class: 'bar ' + x.status, style: 'width:' + (x.hours / max * 100) + '%' }),
          h('div', { class: 'mark', title: 'Average', style: 'left:' + (w.avg / max * 100) + '%' }), h('div', { class: 'mark thr', title: '150% threshold', style: 'left:' + (w.thr / max * 100) + '%' }));
        chart.appendChild(h('div', { class: 'chart-row' }, h('div', { class: 'chart-name', text: x.member.name, title: x.member.name }), track, h('div', { text: UI.hrs(x.hours) })));
      });
      chart.appendChild(h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--ok)' }), 'Balanced'), h('span', {}, h('i', { style: 'background:var(--bad)' }), 'High (over 150% of average)'),
        h('span', {}, h('i', { style: 'background:var(--warn)' }), 'Low (under 50% of average)'), h('span', { text: 'Black dashed line = average · Red dashed line = threshold' })));
    }
    app.appendChild(chart);

    var det = h('div', { class: 'card', style: 'margin-top:16px' }, h('div', { class: 'card-head' }, h('h2', { text: 'Member workload' })));
    w.per.forEach(function (x) {
      var pctAvg = w.avg > 0 ? Math.round(x.hours / w.avg * 100) : 0;
      det.appendChild(h('div', { class: 'row-item' }, UI.avatar(x.member.name), h('div', { class: 'grow' }, h('strong', { text: x.member.name }), h('div', { class: 'muted small', text: x.count + ' task(s) · ' + UI.hrs(x.hours) + (w.avg > 0 ? ' · ' + pctAvg + '% of average' : '') })),
        UI.badge(x.status === 'high' ? 'High workload' : x.status === 'low' ? 'Low workload' : 'Balanced', x.status === 'high' ? 'bad' : x.status === 'low' ? 'warn' : 'ok')));
    });
    app.appendChild(det);

    var warn = h('div', { class: 'card', style: 'margin-top:16px' }, h('div', { class: 'card-head' }, h('h2', { text: 'Imbalance warnings' })));
    var hi = w.per.filter(function (x) { return x.status === 'high'; }), lo = w.per.filter(function (x) { return x.status === 'low'; });
    hi.forEach(function (x) { warn.appendChild(h('div', { class: 'alert bad', text: x.member.name + ' has ' + UI.hrs(x.hours) + ', which is ' + Math.round(x.hours / w.avg * 100) + '% of the team average (limit 150%).' })); });
    lo.forEach(function (x) { warn.appendChild(h('div', { class: 'alert warn', text: x.member.name + ' has a low workload: ' + UI.hrs(x.hours) + ' (' + Math.round(x.hours / w.avg * 100) + '% of average).' })); });
    if (w.unassigned.length) warn.appendChild(h('div', { class: 'alert warn', text: w.unassigned.length + ' unassigned task(s): ' + w.unassigned.map(function (t) { return t.title; }).join(', ') }));
    if (!hi.length && !lo.length && !w.unassigned.length) warn.appendChild(h('div', { class: 'alert ok', text: w.total ? 'No workload imbalance detected.' : 'Nothing to analyze yet.' }));
    app.appendChild(warn);

    var sg = h('div', { class: 'card', style: 'margin-top:16px' }, h('div', { class: 'card-head' }, h('h2', { text: 'Suggested redistribution' })),
      h('p', { class: 'muted small', text: 'Suggestions only use tasks that have not started (Pending). Nothing changes until you confirm.' }));
    if (w.suggestions.length) {
      w.suggestions.forEach(function (s) {
        sg.appendChild(h('div', { class: 'row-item' }, h('div', { class: 'grow' }, h('strong', { text: s.task.title }), h('div', { class: 'muted small', text: 'Move ' + UI.hrs(Number(s.task.hours)) + ' from ' + GP.memberName(s.from) + ' to ' + GP.memberName(s.to) })),
          h('button', { class: 'btn small primary', type: 'button', text: 'Review and reassign', onclick: function () {
            UI.confirm('Reassign task', 'Reassign "' + s.task.title + '" from ' + GP.memberName(s.from) + ' to ' + GP.memberName(s.to) + '?', 'Reassign', function () {
              GP.updateTask(s.task.id, { assigneeId: s.to }); UI.toast('Task reassigned'); render();
            }, false);
          } })));
      });
    } else sg.appendChild(h('p', { text: hi.length ? 'No suitable unstarted task could be moved to reduce the imbalance. Consider splitting a task or moving started work by hand on the Tasks page.' : 'No redistribution is needed right now.' }));
    app.appendChild(sg);
    app.appendChild(h('div', { style: 'margin-top:16px' }, UI.unassignedPanel(p.id, render)));
  }
  render();
})();
