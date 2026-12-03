/* projects.js - landing page: feature list + project management + demo/reset */
(function () {
  'use strict';
  var h = UI.h, grid = document.getElementById('projectGrid');

  var FEATURES = [
    ['📁', 'Multiple projects', 'Create, edit and delete projects with start dates and deadlines.'],
    ['👥', 'Team management', 'Add members with student ID and role. Duplicate IDs are blocked.'],
    ['✔', 'Task board', 'Assign tasks, set hours, priority and status, and filter the board.'],
    ['⚖', 'Workload fairness', 'Compare assigned hours per member and get redistribution ideas.'],
    ['🕒', 'Activity history', 'A timeline of every change made to the project.'],
    ['⏰', 'Deadline alerts', 'Green, orange and red alerts for due and overdue tasks.'],
    ['🔎', 'Unassigned detection', 'Find tasks with no owner and assign them in one click.'],
    ['💾', 'Saved in MySQL', 'Everything is saved on the server with PHP and a MySQL database.']
  ];
  var fg = document.getElementById('featureGrid');
  FEATURES.forEach(function (f) {
    fg.appendChild(h('div', { class: 'card feature' }, h('div', { class: 'f-ico', text: f[0] }), h('h3', { text: f[1] }), h('p', { text: f[2] })));
  });

  function projectForm(p) {
    var err = UI.formError(), m;
    var name = h('input', { type: 'text', maxlength: 80, value: p ? p.name : '', placeholder: 'e.g. Web Technologies Project' });
    var desc = h('textarea', { maxlength: 300, placeholder: 'What is this project about?' }); desc.value = p ? p.description : '';
    var start = h('input', { type: 'date', value: p ? p.start : GP.today() });
    var end = h('input', { type: 'date', value: p ? p.deadline : '' });
    var form = h('form', { class: 'form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var d = { name: name.value.trim(), description: desc.value.trim(), start: start.value, deadline: end.value };
      if (!d.name) return UI.showError(err, 'Enter a project name.');
      if (!d.start || !d.deadline) return UI.showError(err, 'Choose a start date and a deadline.');
      if (d.deadline < d.start) return UI.showError(err, 'The deadline cannot be before the start date.');
      if (p) { GP.updateProject(p.id, d); UI.toast('Project updated'); }
      else { GP.createProject(d); UI.toast('Project created'); }
      m.close(); render();
    } },
      err, UI.field('Project name', name), UI.field('Description', desc),
      h('div', { class: 'two' }, UI.field('Start date', start), UI.field('Deadline', end)),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: 'Cancel', onclick: function () { m.close(); } }), h('button', { class: 'btn primary', type: 'submit', text: p ? 'Save changes' : 'Create project' })));
    m = UI.modal(p ? 'Edit project' : 'Create project', form);
  }

  function render() {
    UI.clear(grid);
    var cur = GP.currentProject(), list = GP.data().projects;
    if (!list.length) {
      grid.appendChild(UI.empty('No projects yet', 'Create your first project, or load the demo project to explore GroupPulse.', [
        h('button', { class: 'btn primary', type: 'button', text: 'Create project', onclick: function () { projectForm(null); } }),
        h('button', { class: 'btn', type: 'button', text: 'Load demo data', onclick: loadDemo })]));
      grid.style.display = 'block'; return;
    }
    grid.style.display = '';
    list.forEach(function (p) {
      var pct = GP.projectProgress(p.id), dl = UI.projectDeadlineInfo(p);
      grid.appendChild(h('div', { class: 'card proj' },
        h('div', { class: 'card-head' }, h('h3', { text: p.name }), p.demo ? UI.badge('Demo', 'info') : (cur && cur.id === p.id ? UI.badge('Selected', 'info') : null)),
        h('p', { class: 'desc', text: p.description || 'No description.' }),
        UI.progress(pct, pct === 100 ? 'ok' : ''),
        h('div', { class: 'proj-meta' }, h('span', { text: pct + '% complete' }), h('span', { text: GP.tasks(p.id).length + ' tasks · ' + GP.members(p.id).length + ' members' })),
        h('div', { class: 'proj-meta' }, h('span', { text: UI.fmtDate(p.start) + ' → ' + UI.fmtDate(p.deadline) }), UI.badge(dl.label, dl.cls)),
        h('div', { class: 'actions left' },
          h('button', { class: 'btn primary small', type: 'button', text: 'Open dashboard', onclick: function () { GP.selectProject(p.id); location.href = 'dashboard.html'; } }),
          h('button', { class: 'btn small', type: 'button', text: 'Edit', onclick: function () { projectForm(p); } }),
          h('button', { class: 'btn small ghost-danger', type: 'button', text: 'Delete', onclick: function () {
            UI.confirm('Delete project', 'Delete "' + p.name + '" with all its members, tasks and history? This cannot be undone.', 'Delete project', function () { GP.deleteProject(p.id); UI.toast('Project deleted'); render(); });
          } }))));
    });
  }

  function loadDemo() {
    if (GP.hasDemo()) { UI.toast('The demo project is already loaded.', 'bad'); return; }
    var has = GP.data().projects.length > 0;
    UI.confirm('Load demo data', has
      ? 'The demo project will be added next to your existing projects. Nothing you already have will be changed or overwritten.'
      : 'Add the sample "AIUB Web Technologies Project" with 4 members and 10 tasks?', 'Add demo project', function () {
      GP.loadDemo(); UI.toast('Demo project added'); render();
    }, false);
  }

  document.getElementById('navCreate').onclick = function () { projectForm(null); };
  document.getElementById('heroCreate').onclick = function () { projectForm(null); };
  document.getElementById('newProject').onclick = function () { projectForm(null); };
  document.getElementById('heroDemo').onclick = function () { loadDemo(); document.getElementById('projects').scrollIntoView(); };
  document.getElementById('loadDemo').onclick = loadDemo;
  document.getElementById('clearDemo').onclick = function () {
    if (!GP.hasDemo()) { UI.toast('There is no demo data to clear.', 'bad'); return; }
    UI.confirm('Clear demo data', 'Remove the demo project and its members, tasks and history? Your own projects are kept.', 'Clear demo data', function () { GP.clearDemo(); UI.toast('Demo data cleared'); render(); });
  };
  document.getElementById('resetAll').onclick = function () {
    UI.confirm('Reset all data', 'Delete ALL projects, members, tasks and history stored by GroupPulse in this browser? This cannot be undone.', 'Reset everything', function () { GP.resetAll(); UI.toast('All data was reset'); render(); });
  };
  render();
})();
