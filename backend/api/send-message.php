<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once dirname(__DIR__) . '/config/db.php';
require_once dirname(__DIR__) . '/config/function.php';

$userData = authenticate_request();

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
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method Not Allowed"]);
    exit();
}

$body = json_decode(file_get_contents("php://input"), true);

$sender_id   = isset($body['sender_id'])   ? intval($body['sender_id'])        : 0;
$receiver_id = isset($body['receiver_id']) ? intval($body['receiver_id'])       : 0;
$message     = isset($body['message'])     ? trim($body['message'])             : '';
$file_url    = isset($body['file_url'])    ? trim($body['file_url'])            : null;
$file_type   = isset($body['file_type'])   ? trim($body['file_type'])           : null;
$file_name   = isset($body['file_name'])   ? trim($body['file_name'])           : null;

// Must have either a message or a file
if ($sender_id === 0 || $receiver_id === 0 || ($message === '' && !$file_url)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "sender_id, receiver_id, and either message or file are required."]);
    exit();
}

try {
    $query = "INSERT INTO messages (sender_id, receiver_id, message, file_url, file_type, file_name, created_at)
              VALUES (:sender_id, :receiver_id, :message, :file_url, :file_type, :file_name, NOW())";
    $stmt = $pdo->prepare($query);
    $stmt->bindValue(':sender_id',   $sender_id,   PDO::PARAM_INT);
    $stmt->bindValue(':receiver_id', $receiver_id, PDO::PARAM_INT);
    $stmt->bindValue(':message',     $message,     PDO::PARAM_STR);
    $stmt->bindValue(':file_url',    $file_url,    $file_url  ? PDO::PARAM_STR : PDO::PARAM_NULL);
    $stmt->bindValue(':file_type',   $file_type,   $file_type ? PDO::PARAM_STR : PDO::PARAM_NULL);
    $stmt->bindValue(':file_name',   $file_name,   $file_name ? PDO::PARAM_STR : PDO::PARAM_NULL);
    $stmt->execute();

    http_response_code(201);
    echo json_encode([
        "status"  => "success",
        "message" => "Message sent successfully.",
        "id"      => $pdo->lastInsertId()
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>
