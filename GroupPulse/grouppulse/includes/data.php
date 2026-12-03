<?php
/* includes/data.php - reads the full app state from MySQL and applies validated changes sent by js/storage.js */
require_once __DIR__ . '/db.php';

class GPValidationError extends Exception {}

const GP_STATUSES   = ['Pending', 'In Progress', 'Completed'];
const GP_PRIORITIES = ['Low', 'Medium', 'High'];
const GP_ACT_TYPES  = ['project', 'member', 'task', 'edit', 'completed', 'status', 'reassign', 'deadline'];
const GP_PROJECT_COOKIE = 'gp_project';

/* ---------- reading ---------- */

/** Returns the whole state in the exact shape the JavaScript expects (camelCase keys). */
function gp_state()
{
    $db = gp_db();
    $projects = array_map(function ($r) {
        return [
            'id' => $r['id'], 'name' => $r['name'], 'description' => $r['description'],
            'start' => $r['start_date'], 'deadline' => $r['deadline'],
            'demo' => (bool)$r['demo'], 'createdAt' => $r['created_at'],
        ];
    }, $db->query('SELECT * FROM projects ORDER BY seq')->fetchAll());

    $members = array_map(function ($r) {
        return ['id' => $r['id'], 'projectId' => $r['project_id'], 'name' => $r['name'], 'studentId' => $r['student_id'], 'role' => $r['role']];
    }, $db->query('SELECT * FROM members ORDER BY seq')->fetchAll());

    $tasks = array_map(function ($r) {
        return [
            'id' => $r['id'], 'projectId' => $r['project_id'], 'title' => $r['title'], 'description' => $r['description'],
            'hours' => (float)$r['hours'], 'deadline' => $r['deadline'], 'priority' => $r['priority'], 'status' => $r['status'],
            'assigneeId' => $r['assignee_id'], 'createdAt' => $r['created_at'],
        ];
    }, $db->query('SELECT * FROM tasks ORDER BY seq')->fetchAll());

    $activities = array_map(function ($r) {
        return ['id' => $r['id'], 'projectId' => $r['project_id'], 'type' => $r['type'], 'text' => $r['text'], 'memberId' => $r['member_id'], 'time' => $r['time']];
    }, $db->query('SELECT * FROM activities ORDER BY seq')->fetchAll());

    // The selected project is remembered per browser in a cookie (set by storage.js)
    $sel = isset($_COOKIE[GP_PROJECT_COOKIE]) ? (string)$_COOKIE[GP_PROJECT_COOKIE] : null;
    $ids = array_column($projects, 'id');
    if (!in_array($sel, $ids, true)) $sel = null;

    return ['projects' => $projects, 'members' => $members, 'tasks' => $tasks, 'activities' => $activities, 'selectedProjectId' => $sel];
}

/* ---------- validation helpers ---------- */

function gp_fail($msg) { throw new GPValidationError($msg); }

function v_id($v, $label = 'id')
{
    if (!is_string($v) || !preg_match('/^[A-Za-z0-9_-]{1,40}$/', $v)) gp_fail("Invalid $label.");
    return $v;
}

function v_text($v, $label, $max, $required = true)
{
    if ($v === null) $v = '';
    if (!is_string($v)) gp_fail("$label must be text.");
    $v = trim($v);
    if ($required && $v === '') gp_fail("$label is required.");
    if (mb_strlen($v) > $max) gp_fail("$label must be at most $max characters.");
    return $v;
}

function v_date($v, $label)
{
    if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) || !checkdate((int)$m[2], (int)$m[3], (int)$m[1])) {
        gp_fail("$label must be a valid date.");
    }
    return $v;
}

function v_enum($v, $allowed, $label)
{
    if (!in_array($v, $allowed, true)) gp_fail("Invalid $label.");
    return $v;
}

function gp_project_exists($pid)
{
    $q = gp_db()->prepare('SELECT 1 FROM projects WHERE id = ?');
    $q->execute([$pid]);
    return (bool)$q->fetchColumn();
}

function gp_member_project($mid)
{
    $q = gp_db()->prepare('SELECT project_id FROM members WHERE id = ?');
    $q->execute([$mid]);
    return $q->fetchColumn();
}

function v_project_ref($o)
{
    $pid = v_id(isset($o['projectId']) ? $o['projectId'] : null, 'project');
    if (!gp_project_exists($pid)) gp_fail('The project does not exist.');
    return $pid;
}

/* ---------- writes (one per collection) ---------- */

function gp_upsert_project($o)
{
    $id    = v_id($o['id']);
    $name  = v_text($o['name'], 'Project name', 80);
    $desc  = v_text(isset($o['description']) ? $o['description'] : '', 'Description', 300, false);
    $start = v_date($o['start'], 'Start date');
    $end   = v_date($o['deadline'], 'Deadline');
    if ($end < $start) gp_fail('The deadline cannot be before the start date.');
    $created = v_text(isset($o['createdAt']) ? $o['createdAt'] : date('c'), 'createdAt', 40);

    gp_db()->prepare('INSERT INTO projects (id, name, description, start_date, deadline, demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), start_date = VALUES(start_date), deadline = VALUES(deadline)')
        ->execute([$id, $name, $desc, $start, $end, empty($o['demo']) ? 0 : 1, $created]);
}

function gp_upsert_member($o)
{
    $id   = v_id($o['id']);
    $pid  = v_project_ref($o);
    $name = v_text($o['name'], 'Member name', 60);
    $sid  = v_text($o['studentId'], 'Student ID', 30);
    $role = v_text($o['role'], 'Role', 50);

    $owner = gp_member_project($id);
    if ($owner !== false && $owner !== $pid) gp_fail('A member cannot be moved to another project.');

    $dup = gp_db()->prepare('SELECT 1 FROM members WHERE project_id = ? AND LOWER(student_id) = LOWER(?) AND id <> ?');
    $dup->execute([$pid, $sid, $id]);
    if ($dup->fetchColumn()) gp_fail("Another member in this project already uses student ID $sid.");

    gp_db()->prepare('INSERT INTO members (id, project_id, name, student_id, role) VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE name = VALUES(name), student_id = VALUES(student_id), role = VALUES(role)')
        ->execute([$id, $pid, $name, $sid, $role]);
}

function gp_upsert_task($o)
{
    $id    = v_id($o['id']);
    $pid   = v_project_ref($o);
    $title = v_text($o['title'], 'Task title', 100);
    $desc  = v_text(isset($o['description']) ? $o['description'] : '', 'Description', 400, false);
    $hours = isset($o['hours']) && is_numeric($o['hours']) ? (float)$o['hours'] : NAN;
    if (!is_finite($hours) || $hours <= 0 || $hours > 500) gp_fail('Estimated hours must be a number between 0.5 and 500.');
    $due   = v_date($o['deadline'], 'Deadline');
    $prio  = v_enum(isset($o['priority']) ? $o['priority'] : null, GP_PRIORITIES, 'priority');
    $stat  = v_enum(isset($o['status']) ? $o['status'] : null, GP_STATUSES, 'status');
    $who   = isset($o['assigneeId']) && $o['assigneeId'] !== '' ? v_id($o['assigneeId'], 'member') : null;
    if ($who !== null && gp_member_project($who) !== $pid) gp_fail('Choose a member of this project, or leave the task unassigned.');
    $created = v_text(isset($o['createdAt']) ? $o['createdAt'] : date('c'), 'createdAt', 40);

    $q = gp_db()->prepare('SELECT project_id FROM tasks WHERE id = ?');
    $q->execute([$id]);
    $owner = $q->fetchColumn();
    if ($owner !== false && $owner !== $pid) gp_fail('A task cannot be moved to another project.');

    gp_db()->prepare('INSERT INTO tasks (id, project_id, title, description, hours, deadline, priority, status, assignee_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), hours = VALUES(hours), deadline = VALUES(deadline),
        priority = VALUES(priority), status = VALUES(status), assignee_id = VALUES(assignee_id)')
        ->execute([$id, $pid, $title, $desc, $hours, $due, $prio, $stat, $who, $created]);
}

function gp_insert_activity($o)
{
    $id   = v_id($o['id']);
    $pid  = v_project_ref($o);
    $type = v_enum(isset($o['type']) ? $o['type'] : null, GP_ACT_TYPES, 'activity type');
    $text = v_text($o['text'], 'Activity text', 1000);
    $mid  = isset($o['memberId']) && $o['memberId'] !== null ? v_id($o['memberId'], 'member') : null;
    $time = v_text($o['time'], 'Activity time', 40);
    // History is append-only: an activity is never changed after it is written
    gp_db()->prepare('INSERT IGNORE INTO activities (id, project_id, type, text, member_id, time) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$id, $pid, $type, $text, $mid, $time]);
}

/* ---------- operation dispatcher ---------- */

/**
 * Applies one operation from storage.js:
 *   {type:"upsert", c:"projects|members|tasks|activities", data:{...}}
 *   {type:"delete", c:"projects|members|tasks", id:"..."}
 *   {type:"reset"}
 * Deleting a project cascades to its members, tasks and history (foreign keys).
 * Deleting a member leaves their tasks unassigned (ON DELETE SET NULL).
 */
function gp_apply_op($op)
{
    if (!is_array($op) || !isset($op['type'])) gp_fail('Malformed operation.');
    $c = isset($op['c']) ? $op['c'] : null;

    switch ($op['type']) {
        case 'upsert':
            $o = isset($op['data']) && is_array($op['data']) ? $op['data'] : gp_fail('Missing data.');
            $o += ['id' => null, 'name' => null, 'start' => null, 'deadline' => null, 'studentId' => null, 'role' => null, 'title' => null, 'text' => null, 'time' => null];
            if ($c === 'projects') return gp_upsert_project($o);
            if ($c === 'members') return gp_upsert_member($o);
            if ($c === 'tasks') return gp_upsert_task($o);
            if ($c === 'activities') return gp_insert_activity($o);
            gp_fail('Unknown collection.');
            // no break needed: gp_fail throws
        case 'delete':
            $tables = ['projects' => 'projects', 'members' => 'members', 'tasks' => 'tasks'];
            if (!isset($tables[$c])) gp_fail('Unknown collection.');
            $id = v_id(isset($op['id']) ? $op['id'] : null);
            gp_db()->prepare('DELETE FROM ' . $tables[$c] . ' WHERE id = ?')->execute([$id]);
            return;
        case 'reset':
            $db = gp_db();
            foreach (['activities', 'tasks', 'members', 'projects'] as $t) $db->exec("DELETE FROM $t");
            return;
        default:
            gp_fail('Unknown operation.');
    }
}
