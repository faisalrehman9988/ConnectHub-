<?php
header("Content-Type: application/json");
require_once 'db_config.php';

$data = json_decode(file_get_contents("php://input"));
$userId1 = $data->user1;
$userId2 = $data->user2;

// 1. Check if a private conversation (is_group = 0) already exists
$stmt = $pdo->prepare("
    SELECT cm1.conversation_id 
    FROM conversation_members cm1
    JOIN conversation_members cm2 ON cm1.conversation_id = cm2.conversation_id
    JOIN conversations c ON cm1.conversation_id = c.id
    WHERE cm1.user_id = ? AND cm2.user_id = ? AND c.is_group = 0
");
$stmt->execute([$userId1, $userId2]);
$conv = $stmt->fetch();

if ($conv) {
    echo json_encode(["status" => "success", "conversation_id" => $conv['conversation_id']]);
} else {
    // 2. Create new conversation
    $pdo->exec("INSERT INTO conversations (title, is_group) VALUES ('Private Chat', 0)");
    $newId = $pdo->lastInsertId();
    
    // 3. Add both members to the conversation
    $stmt = $pdo->prepare("INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?), (?, ?)");
    $stmt->execute([$newId, $userId1, $newId, $userId2]);
    
    echo json_encode(["status" => "success", "conversation_id" => $newId]);
}
?>