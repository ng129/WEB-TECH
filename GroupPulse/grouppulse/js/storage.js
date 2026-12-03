/* storage.js - the ONE shared data layer for every page.
   Server mode (opened through Apache/XAMPP, e.g. http://localhost/grouppulse/): data is loaded from MySQL
   through api.php, and every change is sent to api.php, which validates it and saves it in the database.
   Fallback mode (index.html opened directly from disk, or a server without PHP): data is kept in
   LocalStorage key grouppulse_data_v1, exactly as before.
   Every page uses the same synchronous GP.* functions in both modes. */
(function () {
  'use strict';
  var KEY = 'grouppulse_data_v1', COOKIE = 'gp_project', API = 'api.php';

  /* Ask PHP for the data before the page renders. Returns null when PHP is not available. */
  function fetchServerData() {
    if (!/^https?:$/.test(location.protocol)) return null; // opened from disk (file://): no PHP
    try {
      var x = new XMLHttpRequest();
      x.open('GET', API, false); // synchronous on purpose: every page reads GP.* synchronously on load
      x.setRequestHeader('Accept', 'application/json');
      x.send(null);
      var res;
      try { res = JSON.parse(x.responseText); } catch (e) { return null; } // this server does not run PHP
      if (res && res.ok && res.data && typeof res.data === 'object') return res.data;
      if (res && res.error) alert('GroupPulse: ' + res.error + '\nYour changes will be kept in this browser (LocalStorage) for now.');
    } catch (e) { /* network error: fall back to LocalStorage */ }
    return null;
  }
  var BOOT = fetchServerData();
  var SERVER = !!BOOT;
  function empty() { return { projects: [], members: [], tasks: [], activities: [], selectedProjectId: null }; }

  function normalize(d) {
    var s = empty();
    if (d && typeof d === 'object') {
      ['projects', 'members', 'tasks', 'activities'].forEach(function (k) {
        if (Array.isArray(d[k])) s[k] = d[k].filter(function (x) { return x && typeof x === 'object' && x.id; });
      });
      if (typeof d.selectedProjectId === 'string') s.selectedProjectId = d.selectedProjectId;
    }
    return s;
  }
  function load() {
    if (SERVER) return normalize(BOOT);
    try { var raw = localStorage.getItem(KEY); return raw ? normalize(JSON.parse(raw)) : empty(); }
    catch (e) { return empty(); /* corrupted data: start clean */ }
  }

  var s = load();
  function save() {
    if (SERVER) return; // server mode: changes are sent with sync() instead
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch (e) { alert('GroupPulse could not save data (storage is full or blocked in this browser).'); }
  }

  /* ---------- server sync ----------
     Changes made during one user action are collected and sent together in one request, in order.
     PHP applies them in one transaction. If the server rejects them, the page reloads so it shows
     exactly what is stored in the database. */
  var queue = [], scheduled = false, failed = false;
  function sync(op) {
    if (!SERVER) return;
    queue.push(JSON.parse(JSON.stringify(op)));
    if (!scheduled) { scheduled = true; Promise.resolve().then(flush); }
  }
  function flush() {
    scheduled = false;
    var ops = queue; queue = [];
    if (!ops.length) return;
    var body = JSON.stringify({ ops: ops });
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, credentials: 'same-origin', keepalive: body.length < 60000 })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Invalid response from the server (HTTP ' + r.status + ').' }; }); })
      .then(function (res) { if (!res.ok) fail(res.error); })
      .catch(function () { fail('Could not reach the server.'); });
  }
  function fail(msg) {
    if (failed) return; failed = true;
    alert('GroupPulse could not save your last change: ' + (msg || 'unknown error') + '\nThe page will reload to show the saved data.');
    location.reload();
  }
  /* The selected project is remembered per browser in a cookie, so PHP knows it on the next page load */
  function remember(id) {
    if (!SERVER) return;
    var path = location.pathname.replace(/[^/]*$/, '') || '/';
    document.cookie = COOKIE + '=' + (id ? encodeURIComponent(id) + '; max-age=31536000' : '; max-age=0') + '; path=' + path + '; SameSite=Lax';
  }
  function setSelected(id) { s.selectedProjectId = id; save(); remember(id); }

  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return dateStr(new Date()); }
  function offset(n) { var d = new Date(); d.setDate(d.getDate() + n); return dateStr(d); }

  function find(c, id) { return s[c].find(function (x) { return x.id === id; }) || null; }
  function add(c, o) { o.id = o.id || uid(c.charAt(0)); s[c].push(o); save(); sync({ type: 'upsert', c: c, data: o }); return o; }
  function update(c, id, patch) { var o = find(c, id); if (o) { Object.assign(o, patch); save(); sync({ type: 'upsert', c: c, data: o }); } return o; }
  function remove(c, id) { s[c] = s[c].filter(function (x) { return x.id !== id; }); save(); sync({ type: 'delete', c: c, id: id }); }
  function log(pid, type, text, memberId, ts) {
    var a = { id: uid('a'), projectId: pid, type: type, text: text, memberId: memberId || null, time: ts || new Date().toISOString() };
    s.activities.push(a);
    save(); sync({ type: 'upsert', c: 'activities', data: a });
  }
  function mname(id) { var m = id ? find('members', id) : null; return m ? m.name : 'Unassigned'; }

  var GP = {
    KEY: KEY, SERVER: SERVER, uid: uid, today: today, dateOffset: offset, save: save, find: find, add: add, update: update, remove: remove, log: log,
    data: function () { return s; },
    memberName: mname,
    members: function (pid) { return s.members.filter(function (m) { return m.projectId === pid; }); },
    tasks: function (pid) { return s.tasks.filter(function (t) { return t.projectId === pid; }); },
    activities: function (pid) { return s.activities.filter(function (a) { return a.projectId === pid; }); },

    /* ---- projects ---- */
    currentProject: function () {
      var p = s.selectedProjectId ? find('projects', s.selectedProjectId) : null;
      if (!p && s.projects.length) { p = s.projects[0]; setSelected(p.id); }
      return p;
    },
    selectProject: function (id) { setSelected(id); },
    createProject: function (d) {
      var p = add('projects', { name: d.name, description: d.description, start: d.start, deadline: d.deadline, demo: !!d.demo, createdAt: new Date().toISOString() });
      setSelected(p.id);
      log(p.id, 'project', 'Project "' + p.name + '" was created');
      return p;
    },
    updateProject: function (id, d) {
      var old = Object.assign({}, find('projects', id));
      var p = update('projects', id, d);
      if (old.deadline !== p.deadline) log(id, 'deadline', 'Project deadline changed from ' + old.deadline + ' to ' + p.deadline);
      if (old.name !== p.name || old.description !== p.description || old.start !== p.start) log(id, 'project', 'Project details were edited');
      return p;
    },
    deleteProject: function (id) {
      s.projects = s.projects.filter(function (x) { return x.id !== id; });
      ['members', 'tasks', 'activities'].forEach(function (c) { s[c] = s[c].filter(function (x) { return x.projectId !== id; }); });
      sync({ type: 'delete', c: 'projects', id: id }); // the database removes its members, tasks and history too
      if (s.selectedProjectId === id) setSelected(s.projects.length ? s.projects[0].id : null);
      save();
    },
    projectProgress: function (pid) {
      var ts = GP.tasks(pid);
      return ts.length ? Math.round(ts.filter(function (t) { return t.status === 'Completed'; }).length / ts.length * 100) : 0;
    },

    /* ---- members ---- */
    addMember: function (pid, d) {
      var m = add('members', { projectId: pid, name: d.name, studentId: d.studentId, role: d.role });
      log(pid, 'member', 'Member "' + m.name + '" (' + m.role + ') was added', m.id);
      return m;
    },
    updateMember: function (id, d) {
      var m = update('members', id, d);
      log(m.projectId, 'member', 'Member "' + m.name + '" was edited', m.id);
      return m;
    },
    removeMember: function (id, reassignTo) {
      var m = find('members', id); if (!m) return;
      var target = reassignTo && find('members', reassignTo) && find('members', reassignTo).projectId === m.projectId ? reassignTo : null;
      s.tasks.filter(function (t) { return t.assigneeId === id; }).forEach(function (t) { GP.updateTask(t.id, { assigneeId: target }); });
      remove('members', id);
      log(m.projectId, 'member', 'Member "' + m.name + '" was removed from the project');
    },

    /* ---- tasks ---- */
    addTask: function (pid, d) {
      var t = add('tasks', { projectId: pid, title: d.title, description: d.description, hours: d.hours, deadline: d.deadline, priority: d.priority, status: d.status, assigneeId: d.assigneeId || null, createdAt: new Date().toISOString() });
      log(pid, 'task', 'Task "' + t.title + '" was created' + (t.assigneeId ? ' and assigned to ' + mname(t.assigneeId) : ' (unassigned)'), t.assigneeId);
      return t;
    },
    updateTask: function (id, patch) {
      var t = find('tasks', id); if (!t) return null;
      var old = Object.assign({}, t);
      Object.assign(t, patch); save(); sync({ type: 'upsert', c: 'tasks', data: t });
      var pid = t.projectId, q = '"' + t.title + '"';
      if (old.status !== t.status) {
        if (t.status === 'Completed') log(pid, 'completed', 'Task ' + q + ' was marked as completed', t.assigneeId);
        else log(pid, 'status', 'Status of ' + q + ' changed from ' + old.status + ' to ' + t.status, t.assigneeId);
      }
      if ((old.assigneeId || null) !== (t.assigneeId || null)) log(pid, 'reassign', 'Task ' + q + ' reassigned from ' + mname(old.assigneeId) + ' to ' + mname(t.assigneeId), t.assigneeId);
      if (old.deadline !== t.deadline) log(pid, 'deadline', 'Deadline of ' + q + ' changed from ' + old.deadline + ' to ' + t.deadline, t.assigneeId);
      var f = ['title', 'description', 'hours', 'priority'].filter(function (k) { return old[k] !== t[k]; });
      if (f.length) log(pid, 'edit', 'Task ' + q + ' was edited (' + f.join(', ') + ')', t.assigneeId);
      return t;
    },
    deleteTask: function (id) {
      var t = find('tasks', id); if (!t) return;
      remove('tasks', id);
      log(t.projectId, 'task', 'Task "' + t.title + '" was deleted', t.assigneeId);
    },

    /* ---- demo + reset ---- */
    hasDemo: function () { return s.projects.some(function (p) { return p.demo; }); },
    loadDemo: function () {
      var p = GP.createProject({ name: 'AIUB Web Technologies Project', description: 'Final-week group project: build a complete website using HTML, CSS and JavaScript.', start: offset(-14), deadline: offset(14), demo: true });
      var ppl = [['Member A', '22-00001-1', 'Team Leader'], ['Member B', '22-00002-1', 'Frontend Developer'], ['Member C', '22-00003-1', 'UI/UX Designer'], ['Member D', '22-00004-1', 'Documentation Manager']];
      var ids = ppl.map(function (x) { return GP.addMember(p.id, { name: x[0], studentId: x[1], role: x[2] }).id; });
      // title, member index (-1 = unassigned), hours, priority, status, deadline offset
      var T = [
        ['Build main dashboard page', 0, 12, 'High', 'In Progress', 4],
        ['Implement task board logic', 0, 10, 'High', 'Pending', 6],
        ['Set up LocalStorage module', 0, 8, 'Medium', 'Pending', 2],
        ['Create responsive CSS layout', 1, 6, 'Medium', 'Completed', -3],
        ['Write form validation', 1, 4, 'Medium', 'In Progress', 1],
        ['Design logo and colour palette', 2, 5, 'Low', 'Completed', -5],
        ['Design mobile wireframes', 2, 3, 'Low', 'Pending', -1],
        ['Write project report outline', 3, 3, 'Low', 'Pending', 0],
        ['Prepare testing checklist', -1, 4, 'Medium', 'Pending', 10],
        ['Record demo video', -1, 6, 'High', 'Pending', 3]
      ];
      T.forEach(function (x) {
        GP.addTask(p.id, { title: x[0], description: 'Demo task for the AIUB Web Technologies project.', hours: x[2], deadline: offset(x[5]), priority: x[3], status: 'Pending', assigneeId: x[1] >= 0 ? ids[x[1]] : null });
        var t = s.tasks[s.tasks.length - 1];
        if (x[4] !== 'Pending') GP.updateTask(t.id, { status: x[4] });
      });
      return p;
    },
    clearDemo: function () {
      var demos = s.projects.filter(function (p) { return p.demo; });
      demos.forEach(function (p) { GP.deleteProject(p.id); });
      return demos.length;
    },
    resetAll: function () {
      s = empty();
      try { localStorage.removeItem(KEY); } catch (e) {}
      sync({ type: 'reset' }); remember(null);
    }
  };
  window.GP = GP;
})();
