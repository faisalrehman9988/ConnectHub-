<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once dirname(__DIR__) . '/config/db.php';
require_once dirname(__DIR__) . '/config/function.php';

$userData = authenticate_request();

if (!$userData) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

$current_user_id = 0;
if (is_object($userData) && isset($userData->id)) {
    $current_user_id = intval($userData->id);
} elseif (is_array($userData) && isset($userData['id'])) {
    $current_user_id = intval($userData['id']);
} elseif (is_object($userData) && isset($userData->data->id)) {
    $current_user_id = intval($userData->data->id);
} elseif (is_array($userData) && isset($userData['data']['id'])) {
    $current_user_id = intval($userData['data']['id']);
}

if ($current_user_id === 0) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid user ID in token"]);
    exit();
}

try {
    // is_online is computed live: true only if last_seen was updated within the last 15 seconds.
    // The heartbeat.php endpoint is what keeps last_seen fresh while a user is active.
    $query = "SELECT id, name, email, profile_logo, last_seen,
                     CASE 
                        WHEN last_seen IS NOT NULL AND last_seen >= (NOW() - INTERVAL 15 SECOND) 
                        THEN 1 ELSE 0 
                     END AS is_online
              FROM users 
              WHERE id != :current_id 
              ORDER BY name ASC";
    $stmt = $pdo->prepare($query);
    $stmt->bindValue(':current_id', $current_user_id, PDO::PARAM_INT);
    $stmt->execute();

    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    http_response_code(200);
    echo json_encode([
        "status" => "success",
        "users" => $users
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "Database error: " . $e->getMessage()
    ]);
}
?>