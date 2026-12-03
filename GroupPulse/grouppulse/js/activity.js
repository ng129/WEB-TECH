/* activity.js - activity timeline (no authentication, so the actor is always "System") */
(function () {
  'use strict';
  var h = UI.h, p = UI.init('activity', 'Activity History');
  if (!p) return;
  var app = document.getElementById('app'), filter = '';
  var ICONS = { project: '🚀', member: '👤', task: '➕', edit: '✏️', completed: '✅', status: '🔄', reassign: '🔁', deadline: '⏰' };
  var LABELS = [['', 'All activity'], ['project', 'Project'], ['member', 'Members'], ['task', 'Task created/deleted'], ['edit', 'Task edits'], ['status', 'Status changes'], ['completed', 'Completed'], ['reassign', 'Reassignments'], ['deadline', 'Deadline changes']];

  function render() {
    UI.clear(app);
    var all = GP.activities(p.id).slice().sort(function (a, b) { return a.time < b.time ? 1 : a.time > b.time ? -1 : 0; });
    app.appendChild(h('div', { class: 'page-head' }, h('div', {}, h('h2', { text: 'Contribution tracker' }), h('p', { text: 'Every change in this project. Changes are recorded as system activity because GroupPulse has no user login.' }))));
    if (!all.length) { app.appendChild(UI.empty('No activity yet', 'Changes to members and tasks will appear here.')); return; }
    var sel = UI.select(LABELS, filter); sel.onchange = function () { filter = sel.value; render(); };
    app.appendChild(h('div', { class: 'filters' }, sel));
    var list = all.filter(function (a) { return !filter || a.type === filter; });
    if (!list.length) { app.appendChild(UI.empty('Nothing matches this filter', 'Choose another activity type.')); return; }
    var tl = h('div', { class: 'timeline' });
    list.forEach(function (a) {
      var m = a.memberId ? GP.find('members', a.memberId) : null;
      tl.appendChild(h('div', { class: 'tl-item' }, h('div', { class: 'tl-dot', text: ICONS[a.type] || '•' }), h('div', { text: a.text }),
        h('div', { class: 'tl-meta' }, UI.badge('System', 'muted'), m ? h('span', { text: 'Member: ' + m.name }) : null, h('span', { text: UI.fmtTime(a.time) }))));
    });
    app.appendChild(tl);
  }
  render();
})();
