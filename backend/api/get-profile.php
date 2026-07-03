<?php
// backend/api/get-profile.php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, OPTIONS"); 
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 🛡️ Centralized dependencies paths
require_once dirname(__DIR__) . '/vendor/autoload.php'; // Included in case functions or tokens rely on Composer packages
require_once dirname(__DIR__) . '/config/db.php';
require_once dirname(__DIR__) . '/config/function.php';

// 🛡️ Safe Environment Variable Loader
function loadEnv($path) {
    if (!file_exists($path)) return;
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        list($name, $value) = explode('=', $line, 2);
        $_ENV[trim($name)] = trim($value, '"\' ');
    }
}
// Points to your main ConnectHub root folder configuration
loadEnv(dirname(__DIR__, 2) . '/.env'); 

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method Not Allowed."]);
    exit();
}

// Authenticates the request (Extracts JWT token details or session profiles)
$userData = authenticate_request();

$userId = null;
if (is_object($userData) && isset($userData->id)) {
    $userId = $userData->id;
} elseif (is_array($userData) && isset($userData['id'])) {
    $userId = $userData['id'];
} elseif (is_object($userData) && isset($userData->data->id)) {
    $userId = $userData->data->id;
} elseif (is_array($userData) && isset($userData['data']['id'])) {
    $userId = $userData['data']['id'];
}

if (!$userId) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized access. Invalid token structure."]);
    exit();
}

try {
    // Fetches security cleared user rows
    $query = "SELECT id, name, email, phone, phone_verified, profile_logo, created_at FROM users WHERE id = :id LIMIT 1";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':id', $userId);
    $stmt->execute();
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        http_response_code(200);
        echo json_encode([
            "status" => "success",
            "message" => "Profile data retrieved successfully.",
            "profile" => $user
        ]);
    } else {
        http_response_code(404);
        echo json_encode(["status" => "error", "message" => "User profile not found."]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>