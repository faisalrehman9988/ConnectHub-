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

if ($currentUserId === 0) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

try {
    $stmt = $pdo->prepare("
        SELECT c.id, c.title AS name, c.created_at
        FROM conversations c
        INNER JOIN conversation_members me ON me.conversation_id = c.id
        WHERE c.is_group = 1 AND me.user_id = :current_user_id
        ORDER BY c.created_at DESC
    ");
    $stmt->bindValue(':current_user_id', $currentUserId, PDO::PARAM_INT);
    $stmt->execute();
    $groups = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $memberStmt = $pdo->prepare("
        SELECT cm.user_id, u.name, u.email
        FROM conversation_members cm
        INNER JOIN users u ON u.id = cm.user_id
        WHERE cm.conversation_id = :conversation_id
        ORDER BY u.name ASC
    ");

    foreach ($groups as &$group) {
        $memberStmt->bindValue(':conversation_id', intval($group['id']), PDO::PARAM_INT);
        $memberStmt->execute();
        $members = $memberStmt->fetchAll(PDO::FETCH_ASSOC);
        $group['members'] = $members;
        $group['member_ids'] = array_map(function ($member) {
            return intval($member['user_id']);
        }, $members);
    }

    echo json_encode(["status" => "success", "groups" => $groups]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>
