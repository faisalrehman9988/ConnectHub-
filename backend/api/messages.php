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

$sender_id   = isset($_GET['sender_id'])   ? intval($_GET['sender_id'])   : 0;
$receiver_id = isset($_GET['receiver_id']) ? intval($_GET['receiver_id']) : 0;

if ($sender_id === 0 || $receiver_id === 0) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "sender_id and receiver_id are required"]);
    exit();
}

try {
    // Fetch messages between both users in both directions
    $stmt = $pdo->prepare("
        SELECT * FROM messages 
        WHERE (sender_id = :sender_id AND receiver_id = :receiver_id)
           OR (sender_id = :receiver_id2 AND receiver_id = :sender_id2)
        ORDER BY created_at ASC
    ");
    $stmt->bindValue(':sender_id',    $sender_id,   PDO::PARAM_INT);
    $stmt->bindValue(':receiver_id',  $receiver_id, PDO::PARAM_INT);
    $stmt->bindValue(':sender_id2',   $sender_id,   PDO::PARAM_INT);
    $stmt->bindValue(':receiver_id2', $receiver_id, PDO::PARAM_INT);
    $stmt->execute();

    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

    http_response_code(200);
    echo json_encode([
        "status"   => "success",
        "messages" => $messages
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status"  => "error",
        "message" => "Database error: " . $e->getMessage()
    ]);
}
?>
