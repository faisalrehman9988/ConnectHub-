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

function current_user_id_from_token($userData) {
    if (is_object($userData) && isset($userData->id)) return intval($userData->id);
    if (is_array($userData) && isset($userData['id'])) return intval($userData['id']);
    if (is_object($userData) && isset($userData->data->id)) return intval($userData->data->id);
    if (is_array($userData) && isset($userData['data']['id'])) return intval($userData['data']['id']);
    return 0;
}

$currentUserId = current_user_id_from_token(authenticate_request());
$conversationId = isset($_GET['conversation_id']) ? intval($_GET['conversation_id']) : 0;

if ($currentUserId === 0 || $conversationId === 0) {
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
        SELECT m.id, m.conversation_id, m.sender_id, u.name AS sender_name, m.message, m.created_at
        FROM messages m
        INNER JOIN users u ON u.id = m.sender_id
        WHERE m.conversation_id = :conversation_id
        ORDER BY m.created_at ASC
    ");
    $stmt->bindValue(':conversation_id', $conversationId, PDO::PARAM_INT);
    $stmt->execute();

    echo json_encode(["status" => "success", "messages" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>
