<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once dirname(__DIR__) . '/config/db.php';
require_once dirname(__DIR__) . '/config/function.php';

function current_user_id_from_token($userData) {
    if (is_object($userData) && isset($userData->id)) return intval($userData->id);
    if (is_array($userData) && isset($userData['id'])) return intval($userData['id']);
    if (is_object($userData) && isset($userData->data->id)) return intval($userData->data->id);
    if (is_array($userData) && isset($userData['data']['id'])) return intval($userData['data']['id']);
    return 0;
}

$currentUserId = current_user_id_from_token(authenticate_request());
$data = json_decode(file_get_contents("php://input"), true);
$conversationId = isset($data['conversation_id']) ? intval($data['conversation_id']) : 0;
$message = isset($data['message']) ? trim($data['message']) : '';

if ($currentUserId === 0 || $conversationId === 0 || $message === '') {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid request"]);
    exit();
}

try {
    $memberCheck = $pdo->prepare("SELECT 1 FROM conversation_members WHERE conversation_id = :conversation_id AND user_id = :user_id");
    $memberCheck->bindValue(':conversation_id', $conversationId, PDO::PARAM_INT);
    $memberCheck->bindValue(':user_id', $currentUserId, PDO::PARAM_INT);
    $memberCheck->execute();

    if (!$memberCheck->fetch()) {
        http_response_code(403);
        echo json_encode(["status" => "error", "message" => "You are not a member of this group"]);
        exit();
    }

    $stmt = $pdo->prepare("
        INSERT INTO messages (conversation_id, sender_id, receiver_id, message, created_at)
        VALUES (:conversation_id, :sender_id, 0, :message, NOW())
    ");
    $stmt->bindValue(':conversation_id', $conversationId, PDO::PARAM_INT);
    $stmt->bindValue(':sender_id', $currentUserId, PDO::PARAM_INT);
    $stmt->bindValue(':message', $message, PDO::PARAM_STR);
    $stmt->execute();

    echo json_encode(["status" => "success", "message" => "Message sent"]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>
