/* team.js */
(function () {
  'use strict';
  var h = UI.h, p = UI.init('team', 'Team');
  if (!p) return;
  var app = document.getElementById('app');

  function memberForm(m) {
    var err = UI.formError(), md;
    var name = h('input', { type: 'text', maxlength: 60, value: m ? m.name : '', placeholder: 'Full name' });
    var sid = h('input', { type: 'text', maxlength: 30, value: m ? m.studentId : '', placeholder: 'e.g. 22-12345-1' });
    var role = h('input', { type: 'text', maxlength: 50, list: 'roles', value: m ? m.role : '', placeholder: 'e.g. Frontend Developer' });
    var dl = h('datalist', { id: 'roles' }, ['Team Leader', 'Frontend Developer', 'UI/UX Designer', 'Documentation Manager', 'Tester', 'Presenter'].map(function (r) { return h('option', { value: r }); }));
    var form = h('form', { class: 'form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var d = { name: name.value.trim(), studentId: sid.value.trim(), role: role.value.trim() };
      if (!d.name) return UI.showError(err, 'Enter the member name.');
      if (!d.studentId) return UI.showError(err, 'Enter the student ID.');
      if (!d.role) return UI.showError(err, 'Enter the member role.');
      var dup = GP.members(p.id).some(function (x) { return (!m || x.id !== m.id) && x.studentId.toLowerCase() === d.studentId.toLowerCase(); });
      if (dup) return UI.showError(err, 'Another member in this project already uses student ID ' + d.studentId + '.');
      if (m) { GP.updateMember(m.id, d); UI.toast('Member updated'); } else { GP.addMember(p.id, d); UI.toast('Member added'); }
      md.close(); render();
    } }, err, UI.field('Name', name), UI.field('Student ID', sid), UI.field('Role', role), dl,
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: function () { md.close(); } }), h('button', { class: 'btn primary', type: 'submit', text: m ? 'Save changes' : 'Add member' })));
    md = UI.modal(m ? 'Edit member' : 'Add member', form);
  }

  function removeFlow(m) {
    var mine = GP.tasks(p.id).filter(function (t) { return t.assigneeId === m.id; });
    if (!mine.length) {
      UI.confirm('Remove member', 'Remove ' + m.name + ' from this project?', 'Remove member', function () { GP.removeMember(m.id, null); UI.toast('Member removed'); render(); });
      return;
    }
    var others = GP.members(p.id).filter(function (x) { return x.id !== m.id; }), md;
    var sel = UI.select([['', 'Leave tasks unassigned']].concat(others.map(function (o) { return [o.id, 'Reassign to ' + o.name]; })), '');
    var form = h('form', { class: 'form', onsubmit: function (e) {
      e.preventDefault();
      GP.removeMember(m.id, sel.value || null);
      UI.toast('Member removed, ' + mine.length + ' task(s) updated'); md.close(); render();
    } }, h('p', { text: m.name + ' has ' + mine.length + ' assigned task(s). Choose what happens to them.' }), UI.field('Assigned tasks', sel),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: function () { md.close(); } }), h('button', { class: 'btn danger', type: 'submit', text: 'Remove member' })));
    md = UI.modal('Remove member', form);
  }

  function render() {
    UI.clear(app);
    var ms = GP.members(p.id), ts = GP.tasks(p.id);
    app.appendChild(h('div', { class: 'page-head' }, h('div', {}, h('h2', { text: 'Team members' }), h('p', { text: ms.length + ' member' + (ms.length === 1 ? '' : 's') + ' in ' + p.name })),
      h('button', { class: 'btn primary', type: 'button', text: 'Add member', onclick: function () { memberForm(null); } })));
    if (!ms.length) { app.appendChild(UI.empty('No team members yet', 'Add the people working on this project so you can assign tasks.', [h('button', { class: 'btn primary', type: 'button', text: 'Add member', onclick: function () { memberForm(null); } })])); return; }
    var g = h('div', { class: 'grid g-cards' });
    ms.forEach(function (m) {
      var mine = ts.filter(function (t) { return t.assigneeId === m.id; });
      var hrs = mine.reduce(function (a, t) { return a + Number(t.hours || 0); }, 0);
      var doneN = mine.filter(function (t) { return t.status === 'Completed'; }).length;
      g.appendChild(h('div', { class: 'card' },
        h('div', { class: 'member-top' }, UI.avatar(m.name), h('div', {}, h('h3', { text: m.name }), h('div', { class: 'muted small', text: 'ID: ' + m.studentId }))),
        UI.badge(m.role, 'info'),
        h('div', { class: 'member-stats' }, h('div', {}, h('b', { text: String(mine.length) }), h('span', { class: 'small muted', text: 'Assigned tasks' })), h('div', {}, h('b', { text: String(doneN) }), h('span', { class: 'small muted', text: 'Completed' })), h('div', {}, h('b', { text: UI.hrs(hrs) }), h('span', { class: 'small muted', text: 'Est. hours' }))),
        h('div', { class: 'actions left' }, h('button', { class: 'btn small', type: 'button', text: 'Edit', onclick: function () { memberForm(m); } }), h('button', { class: 'btn small ghost-danger', type: 'button', text: 'Remove', onclick: function () { removeFlow(m); } }))));
    });
    app.appendChild(g);
  }
  render();
})();
