<?php
/* api.php - JSON endpoint used by js/storage.js
 *   GET  api.php          -> { ok: true, data: { projects, members, tasks, activities, selectedProjectId } }
 *   POST api.php {ops:[]} -> applies all operations in ONE transaction -> { ok: true } or { ok: false, error }
 */
require_once __DIR__ . '/includes/data.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function gp_out($payload, $code = 200)
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $db = gp_db();
} catch (Exception $e) {
    gp_out(['ok' => false, 'error' => 'Database connection failed. Check config.php and make sure MySQL is running.'], 500);
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    gp_out(['ok' => true, 'data' => gp_state()]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    gp_out(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

// Only accept JSON bodies: forms on other websites cannot send this content type without a CORS preflight
$ctype = isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
if (stripos($ctype, 'application/json') !== 0) {
    gp_out(['ok' => false, 'error' => 'Expected a JSON request.'], 415);
}

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body) || !isset($body['ops']) || !is_array($body['ops'])) {
    gp_out(['ok' => false, 'error' => 'Malformed request.'], 400);
}
if (count($body['ops']) > 1000) {
    gp_out(['ok' => false, 'error' => 'Too many changes in one request.'], 413);
}

try {
    $db->beginTransaction();
    foreach ($body['ops'] as $op) gp_apply_op($op);
    $db->commit();
    gp_out(['ok' => true]);
} catch (GPValidationError $e) {
    $db->rollBack();
    gp_out(['ok' => false, 'error' => $e->getMessage()], 422);
} catch (PDOException $e) {
    if ($db->inTransaction()) $db->rollBack();
    $dup = $e->getCode() === '23000';
    gp_out(['ok' => false, 'error' => $dup ? 'This change conflicts with existing data.' : 'A database error occurred.'], $dup ? 409 : 500);
}
