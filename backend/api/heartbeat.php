<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once dirname(__DIR__) . '/config/db.php';
require_once dirname(__DIR__) . '/config/function.php';

$userData = authenticate_request();
if (!$userData) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

$current_user_id = intval(is_object($userData) ? $userData->id : $userData['id']);

$stmt = $pdo->prepare("UPDATE users SET last_seen = NOW() WHERE id = :id");
$stmt->execute([':id' => $current_user_id]);

echo json_encode(["status" => "success"]);