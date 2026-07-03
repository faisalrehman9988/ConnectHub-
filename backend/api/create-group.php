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
$name = isset($data['name']) ? trim($data['name']) : '';
$memberIds = isset($data['member_ids']) && is_array($data['member_ids']) ? $data['member_ids'] : [];

if ($currentUserId === 0) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

if ($name === '') {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Group name is required"]);
    exit();
}

$memberIds = array_values(array_unique(array_filter(array_map('intval', $memberIds), function ($id) use ($currentUserId) {
    return $id > 0 && $id !== $currentUserId;
})));

if (count($memberIds) === 0) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Select at least one member"]);
    exit();
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare("INSERT INTO conversations (title, is_group) VALUES (:title, 1)");
    $stmt->bindValue(':title', $name, PDO::PARAM_STR);
    $stmt->execute();
    $conversationId = intval($pdo->lastInsertId());

    $allMemberIds = array_merge([$currentUserId], $memberIds);
    $memberStmt = $pdo->prepare("INSERT INTO conversation_members (conversation_id, user_id) VALUES (:conversation_id, :user_id)");

    foreach ($allMemberIds as $memberId) {
        $memberStmt->bindValue(':conversation_id', $conversationId, PDO::PARAM_INT);
        $memberStmt->bindValue(':user_id', $memberId, PDO::PARAM_INT);
        $memberStmt->execute();
    }

    $pdo->commit();

    echo json_encode([
        "status" => "success",
        "group" => [
            "id" => $conversationId,
            "name" => $name,
            "member_ids" => $allMemberIds
        ]
    ]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>
