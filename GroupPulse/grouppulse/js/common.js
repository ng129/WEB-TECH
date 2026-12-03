/* common.js - shared UI helpers used by every page (safe DOM rendering, layout, modals, workload maths) */
(function () {
  'use strict';
  var UI = {};

  /* Safe element builder: text is always inserted as text, never as HTML */
  function h(tag, props) {
    var e = document.createElement(tag), k, v;
    props = props || {};
    for (k in props) {
      v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'value') e.value = v;
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    }
    Array.prototype.slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) return c.forEach(add);
      if (c == null || c === false) return;
      e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  UI.h = h;
  UI.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  /* ---------- dates ---------- */
  UI.today = GP.today;
  UI.daysUntil = function (s) {
    var a = s.split('-').map(Number), b = GP.today().split('-').map(Number);
    return Math.round((Date.UTC(a[0], a[1] - 1, a[2]) - Date.UTC(b[0], b[1] - 1, b[2])) / 864e5);
  };
  UI.fmtDate = function (s) {
    if (!s) return '-';
    var p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  };
  UI.fmtTime = function (iso) {
    return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  UI.deadlineInfo = function (t) {
    if (t.status === 'Completed') return { cls: 'ok', label: 'Completed' };
    var d = UI.daysUntil(t.deadline);
    if (d < 0) return { cls: 'bad', label: 'Overdue by ' + plural(-d, 'day') };
    if (d === 0) return { cls: 'warn', label: 'Due today' };
    if (d <= 3) return { cls: 'warn', label: 'Due in ' + plural(d, 'day') };
    return { cls: 'ok', label: 'Due in ' + plural(d, 'day') };
  };
  UI.projectDeadlineInfo = function (p) {
    var d = UI.daysUntil(p.deadline);
    if (d < 0) return { cls: 'bad', label: 'Project deadline passed ' + plural(-d, 'day') + ' ago' };
    if (d === 0) return { cls: 'warn', label: 'Project due today' };
    if (d <= 3) return { cls: 'warn', label: plural(d, 'day') + ' left' };
    return { cls: 'ok', label: plural(d, 'day') + ' left' };
  };

  /* ---------- small components ---------- */
  UI.badge = function (text, cls) { return h('span', { class: 'badge b-' + (cls || 'muted'), text: text }); };
  UI.statusBadge = function (s) { return UI.badge(s, s === 'Completed' ? 'ok' : s === 'In Progress' ? 'info' : 'muted'); };
  UI.priorityBadge = function (p) { return UI.badge(p, p === 'High' ? 'bad' : p === 'Medium' ? 'warn' : 'info'); };
  UI.initials = function (n) { return n.trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(''); };
  UI.avatar = function (n) { return h('span', { class: 'avatar', text: UI.initials(n) }); };
  UI.progress = function (pct, cls) {
    return h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
      h('div', { class: 'progress-fill ' + (cls || ''), style: 'width:' + pct + '%' }));
  };
  UI.empty = function (title, text, actions) {
    return h('div', { class: 'empty' }, h('div', { class: 'empty-ico', text: '📭' }), h('h3', { text: title }), h('p', { text: text }), actions ? h('div', { class: 'actions center' }, actions) : null);
  };
  UI.stat = function (label, value, cls) {
    return h('div', { class: 'card stat ' + (cls || '') }, h('div', { class: 'stat-val', text: String(value) }), h('div', { class: 'stat-lbl', text: label }));
  };
  UI.field = function (label, input, hint) {
    return h('label', { class: 'field' }, h('span', { class: 'lbl', text: label }), input, hint ? h('small', { text: hint }) : null);
  };
  UI.select = function (opts, value, attrs) {
    var sel = h('select', attrs || {});
    opts.forEach(function (o) { var a = Array.isArray(o) ? o : [o, o]; sel.appendChild(h('option', { value: a[0], text: a[1] })); });
    sel.value = value == null ? '' : value;
    return sel;
  };
  UI.formError = function () { return h('div', { class: 'form-error', role: 'alert', hidden: true }); };
  UI.showError = function (box, msg) { box.textContent = msg; box.hidden = !msg; };

  UI.toast = function (msg, type) {
    var box = document.getElementById('toasts'); if (!box) return;
    var t = h('div', { class: 'toast ' + (type || 'ok'), text: msg });
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
  };
  UI.modal = function (title, body) {
    var root = document.getElementById('modalRoot');
    function onKey(e) { if (e.key === 'Escape') close(); }
    function close() { back.remove(); document.removeEventListener('keydown', onKey); }
    var back = h('div', { class: 'backdrop', onclick: function (e) { if (e.target === back) close(); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'modal-head' }, h('h3', { text: title }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: close, text: '✕' })),
        body));
    root.appendChild(back);
    document.addEventListener('keydown', onKey);
    var f = back.querySelector('input,select,textarea'); if (f) f.focus();
    return { close: close };
  };
  UI.confirm = function (title, message, yesLabel, onYes, danger) {
    var m;
    var body = h('div', { class: 'form' }, h('p', { text: message }),
      h('div', { class: 'actions' },
        h('button', { class: 'btn', type: 'button', onclick: function () { m.close(); }, text: 'Cancel' }),
        h('button', { class: 'btn ' + (danger === false ? 'primary' : 'danger'), type: 'button', text: yesLabel, onclick: function () { m.close(); onYes(); } })));
    m = UI.modal(title, body);
  };

  /* ---------- page layout (sidebar + topbar) ---------- */
  UI.NAV = [['dashboard', 'dashboard.html', 'Dashboard', '▦'], ['team', 'team.html', 'Team', '👥'], ['tasks', 'tasks.html', 'Tasks', '✔'], ['workload', 'workload.html', 'Workload', '⚖'], ['activity', 'activity.html', 'Activity', '🕒']];
  UI.init = function (active, title) {
    var sb = document.getElementById('sidebar'), tb = document.getElementById('topbar'), app = document.getElementById('app');
    var p = GP.currentProject();
    sb.appendChild(h('a', { class: 'brand', href: 'index.html' }, h('span', { class: 'logo', text: 'G' }), h('span', { text: 'GroupPulse' })));
    sb.appendChild(h('nav', { class: 'nav' }, UI.NAV.map(function (n) {
      return h('a', { href: n[1], class: 'nav-link' + (n[0] === active ? ' active' : '') }, h('span', { class: 'ico', text: n[3] }), n[2]);
    })));
    sb.appendChild(h('div', { class: 'sb-foot' },
      h('a', { class: 'nav-link', href: 'index.html#projects' }, h('span', { class: 'ico', text: '📁' }), 'All projects'),
      h('a', { class: 'nav-link', href: 'index.html' }, h('span', { class: 'ico', text: '🏠' }), 'Home')));
    tb.appendChild(h('button', { class: 'icon-btn menu-btn', type: 'button', 'aria-label': 'Menu', text: '☰', onclick: function () { sb.classList.toggle('open'); } }));
    tb.appendChild(h('h1', { text: title }));
    tb.appendChild(h('a', { class: 'proj-chip', href: 'index.html#projects', title: 'Switch project', text: p ? '📁 ' + p.name : 'No project selected' }));
    if (!p) {
      app.appendChild(UI.empty('No project selected', 'Create a project or open an existing one to use this page.', [h('a', { class: 'btn primary', href: 'index.html#projects', text: 'Go to projects' })]));
      return null;
    }
    return p;
  };

  /* ---------- workload analysis (used by dashboard + workload page) ---------- */
  UI.workload = function (pid) {
    var ms = GP.members(pid), ts = GP.tasks(pid);
    var ids = {}; ms.forEach(function (m) { ids[m.id] = true; });
    var per = ms.map(function (m) {
      var mine = ts.filter(function (t) { return t.assigneeId === m.id; });
      return { member: m, count: mine.length, hours: mine.reduce(function (a, t) { return a + Number(t.hours || 0); }, 0), status: 'ok' };
    });
    var total = per.reduce(function (a, x) { return a + x.hours; }, 0);
    var avg = ms.length ? total / ms.length : 0, thr = avg * 1.5;
    per.forEach(function (x) { if (avg > 0) x.status = x.hours > thr ? 'high' : (x.hours < avg * 0.5 ? 'low' : 'ok'); });
    var unassigned = ts.filter(function (t) { return !t.assigneeId || !ids[t.assigneeId]; });
    return { per: per, total: total, avg: avg, thr: thr, unassigned: unassigned, suggestions: suggest(per, ts, avg, thr) };
  };
  function suggest(per, ts, avg, thr) {
    var out = [];
    if (per.length < 2 || avg <= 0) return out;
    var sim = {}, used = {};
    per.forEach(function (x) { sim[x.member.id] = x.hours; });
    for (var i = 0; i < 10; i++) {
      var keys = Object.keys(sim);
      var hi = keys.reduce(function (a, b) { return sim[b] > sim[a] ? b : a; });
      if (sim[hi] <= thr) break;
      var lo = keys.reduce(function (a, b) { return sim[b] < sim[a] ? b : a; });
      var c = ts.filter(function (t) { return t.assigneeId === hi && t.status === 'Pending' && !used[t.id] && sim[lo] + Number(t.hours) < sim[hi]; });
      if (!c.length) break;
      c.sort(function (a, b) {
        return Math.abs((sim[hi] - a.hours) - (sim[lo] + Number(a.hours))) - Math.abs((sim[hi] - b.hours) - (sim[lo] + Number(b.hours)));
      });
      var t = c[0];
      out.push({ task: t, from: hi, to: lo });
      sim[hi] -= Number(t.hours); sim[lo] += Number(t.hours); used[t.id] = true;
    }
    return out;
  }
  UI.hrs = function (n) { return (Math.round(n * 10) / 10) + 'h'; };

  /* ---------- unassigned task panel with direct assignment ---------- */
  UI.unassignedPanel = function (pid, onChange) {
    var list = UI.workload(pid).unassigned, ms = GP.members(pid);
    var card = h('div', { class: 'card' + (list.length ? ' card-warn' : '') });
    card.appendChild(h('div', { class: 'card-head' }, h('h2', { text: 'Unassigned tasks' }), UI.badge(String(list.length), list.length ? 'warn' : 'ok')));
    if (!list.length) { card.appendChild(h('p', { class: 'muted', text: 'Every task has an owner. Nice work.' })); return card; }
    if (!ms.length) { card.appendChild(h('p', { class: 'muted', text: 'Add team members first, then you can assign these tasks.' })); card.appendChild(h('a', { class: 'btn small', href: 'team.html', text: 'Add members' })); }
    list.forEach(function (t) {
      var sel = UI.select([['', 'Choose member...']].concat(ms.map(function (m) { return [m.id, m.name]; })), '');
      var row = h('div', { class: 'row-item' },
        h('div', { class: 'grow' }, h('strong', { text: t.title }), h('div', { class: 'muted small', text: UI.hrs(Number(t.hours)) + ' · due ' + UI.fmtDate(t.deadline) })),
        ms.length ? [sel, h('button', { class: 'btn small primary', type: 'button', text: 'Assign', onclick: function () {
          if (!sel.value || !GP.find('members', sel.value) || GP.find('members', sel.value).projectId !== pid) { UI.toast('Choose a team member first.', 'bad'); return; }
          GP.updateTask(t.id, { assigneeId: sel.value });
          UI.toast('Task assigned to ' + GP.memberName(sel.value));
          onChange();
        } })] : null);
      card.appendChild(row);
    });
    return card;
  };

  window.UI = UI;
})();
