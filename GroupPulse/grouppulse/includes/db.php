<?php
/* includes/db.php - PDO connection. Creates the database and tables on first run. */

function gp_db()
{
    static $pdo = null;
    if ($pdo) return $pdo;

    $cfg = require __DIR__ . '/../config.php';
    if (!preg_match('/^\w+$/', $cfg['db_name'])) {
        throw new RuntimeException('Invalid database name in config.php');
    }

    $dsn = 'mysql:host=' . $cfg['db_host'] . ';port=' . (int)$cfg['db_port'] . ';charset=utf8mb4';
    $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    $db = $cfg['db_name'];
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("USE `$db`");

    // Install the schema once (when the last table does not exist yet)
    if (!$pdo->query("SHOW TABLES LIKE 'activities'")->fetch()) {
        $sql = preg_replace('/^\s*--.*$/m', '', file_get_contents(__DIR__ . '/../database.sql'));
        foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
            $pdo->exec($stmt);
        }
    }
    return $pdo;
}
