/* tasks.js */
(function () {
  'use strict';
  var h = UI.h, p = UI.init('tasks', 'Tasks');
  if (!p) return;
  var app = document.getElementById('app'), fStatus = '', fPrio = '';
  var STATUSES = ['Pending', 'In Progress', 'Completed'], PRIOS = ['Low', 'Medium', 'High'];

  function memberOpts() { return [['', 'Unassigned']].concat(GP.members(p.id).map(function (m) { return [m.id, m.name]; })); }

  function taskForm(t) {
    var err = UI.formError(), md;
    var title = h('input', { type: 'text', maxlength: 100, value: t ? t.title : '', placeholder: 'e.g. Design the login page' });
    var desc = h('textarea', { maxlength: 400, placeholder: 'What needs to be done?' }); desc.value = t ? t.description : '';
    var who = UI.select(memberOpts(), t ? t.assigneeId || '' : '');
    var hours = h('input', { type: 'number', min: '0.5', max: '500', step: '0.5', value: t ? t.hours : '', placeholder: 'e.g. 6' });
    var due = h('input', { type: 'date', value: t ? t.deadline : '' });
    var prio = UI.select(PRIOS, t ? t.priority : 'Medium'), stat = UI.select(STATUSES, t ? t.status : 'Pending');
    var form = h('form', { class: 'form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var d = { title: title.value.trim(), description: desc.value.trim(), assigneeId: who.value || null, hours: parseFloat(hours.value), deadline: due.value, priority: prio.value, status: stat.value };
      if (!d.title) return UI.showError(err, 'Enter a task title.');
      if (!isFinite(d.hours) || d.hours <= 0 || d.hours > 500) return UI.showError(err, 'Estimated hours must be a number between 0.5 and 500.');
      if (!d.deadline) return UI.showError(err, 'Choose a deadline.');
      if (d.assigneeId && (!GP.find('members', d.assigneeId) || GP.find('members', d.assigneeId).projectId !== p.id)) return UI.showError(err, 'Choose a member of this project, or leave the task unassigned.');
      if (STATUSES.indexOf(d.status) < 0 || PRIOS.indexOf(d.priority) < 0) return UI.showError(err, 'Choose a valid status and priority.');
      if (t) { GP.updateTask(t.id, d); UI.toast('Task updated'); } else { GP.addTask(p.id, d); UI.toast('Task created'); }
      md.close(); render();
    } }, err, UI.field('Title', title), UI.field('Description', desc),
      h('div', { class: 'two' }, UI.field('Assigned to', who, GP.members(p.id).length ? null : 'Add team members to assign tasks.'), UI.field('Estimated hours', hours)),
      h('div', { class: 'two' }, UI.field('Deadline', due), UI.field('Priority', prio)),
      UI.field('Status', stat),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: function () { md.close(); } }), h('button', { class: 'btn primary', type: 'submit', text: t ? 'Save changes' : 'Create task' })));
    md = UI.modal(t ? 'Edit task' : 'New task', form);
  }

  function card(t) {
    var dl = UI.deadlineInfo(t);
    var who = UI.select(memberOpts(), t.assigneeId || '');
    who.onchange = function () { GP.updateTask(t.id, { assigneeId: who.value || null }); UI.toast('Assignment updated'); render(); };
    var st = UI.select(STATUSES, t.status);
    st.onchange = function () { GP.updateTask(t.id, { status: st.value }); UI.toast('Status updated'); render(); };
    return h('div', { class: 'task p-' + t.priority },
      h('h4', { text: t.title }), t.description ? h('p', { text: t.description }) : null,
      h('div', { class: 'chips' }, UI.priorityBadge(t.priority), UI.badge(UI.hrs(Number(t.hours)), 'muted'), UI.badge(dl.label, dl.cls), t.assigneeId ? null : UI.badge('Unassigned', 'warn')),
      h('div', { class: 'muted small', text: 'Deadline: ' + UI.fmtDate(t.deadline) }),
      h('div', { class: 'inline' }, who, st),
      h('div', { class: 'actions left' }, h('button', { class: 'btn small', type: 'button', text: 'Edit', onclick: function () { taskForm(t); } }),
        h('button', { class: 'btn small ghost-danger', type: 'button', text: 'Delete', onclick: function () {
          UI.confirm('Delete task', 'Delete "' + t.title + '"?', 'Delete task', function () { GP.deleteTask(t.id); UI.toast('Task deleted'); render(); });
        } })));
  }

  function render() {
    UI.clear(app);
    var all = GP.tasks(p.id);
    app.appendChild(h('div', { class: 'page-head' }, h('div', {}, h('h2', { text: 'Task board' }), h('p', { text: all.length + ' task' + (all.length === 1 ? '' : 's') + ' in ' + p.name })),
      h('button', { class: 'btn primary', type: 'button', text: 'New task', onclick: function () { taskForm(null); } })));
    if (!all.length) { app.appendChild(UI.empty('No tasks yet', 'Create the first task for this project.', [h('button', { class: 'btn primary', type: 'button', text: 'New task', onclick: function () { taskForm(null); } })])); return; }
    var fs = UI.select([['', 'All statuses']].concat(STATUSES), fStatus), fp = UI.select([['', 'All priorities']].concat(PRIOS), fPrio);
    fs.onchange = function () { fStatus = fs.value; render(); }; fp.onchange = function () { fPrio = fp.value; render(); };
    app.appendChild(h('div', { class: 'filters' }, fs, fp, (fStatus || fPrio) ? h('button', { class: 'btn', type: 'button', text: 'Clear filters', onclick: function () { fStatus = fPrio = ''; render(); } }) : null));
    var shown = all.filter(function (t) { return (!fStatus || t.status === fStatus) && (!fPrio || t.priority === fPrio); });
    if (!shown.length) { app.appendChild(UI.empty('No tasks match these filters', 'Try a different status or priority.')); return; }
    var board = h('div', { class: 'board' });
    STATUSES.forEach(function (s) {
      var col = shown.filter(function (t) { return t.status === s; });
      if (fStatus && fStatus !== s) return;
      var c = h('div', { class: 'col' }, h('div', { class: 'col-head' }, h('span', { text: s }), UI.badge(String(col.length), 'info')));
      if (!col.length) c.appendChild(h('p', { class: 'muted small', style: 'padding:0 6px', text: 'No tasks here.' }));
      col.forEach(function (t) { c.appendChild(card(t)); });
      board.appendChild(c);
    });
    if (fStatus) board.style.gridTemplateColumns = '1fr';
    app.appendChild(board);
  }
  render();
})();
