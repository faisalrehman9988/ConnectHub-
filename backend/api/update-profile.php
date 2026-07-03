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

$userData = authenticate_request();

$userId = 0;
if (is_object($userData) && isset($userData->id)) {
    $userId = intval($userData->id);
} elseif (is_array($userData) && isset($userData['id'])) {
    $userId = intval($userData['id']);
} elseif (is_object($userData) && isset($userData->data->id)) {
    $userId = intval($userData->data->id);
} elseif (is_array($userData) && isset($userData['data']['id'])) {
    $userId = intval($userData['data']['id']);
}

if ($userId === 0) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized access. Invalid token structure."]);
    exit();
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "No file uploaded or upload error."]);
    exit();
}

$file = $_FILES['file'];

// Only allow image files for profile logos
$allowedExt = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

if (!in_array($ext, $allowedExt)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Only image files (jpg, jpeg, png, gif, webp) are allowed."]);
    exit();
}

// Max 5MB for profile photos
if ($file['size'] > 5 * 1024 * 1024) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "File exceeds 5MB limit."]);
    exit();
}

// Save into backend/uploads/profile_logos/
$uploadDir = dirname(__DIR__) . '/uploads/profile_logos/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$newFileName = 'user_' . $userId . '_' . time() . '.' . $ext;
$destPath = $uploadDir . $newFileName;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Failed to save uploaded file."]);
    exit();
}

// Build the public URL — adjust the base path if your folder structure differs
$fileUrl = "http://localhost/ConnectHub/backend/uploads/profile_logos/" . $newFileName;

try {
    // Optionally delete the old logo file from disk before saving the new path
    $oldStmt = $pdo->prepare("SELECT profile_logo FROM users WHERE id = :id LIMIT 1");
    $oldStmt->bindValue(':id', $userId, PDO::PARAM_INT);
    $oldStmt->execute();
    $old = $oldStmt->fetch(PDO::FETCH_ASSOC);
    if ($old && !empty($old['profile_logo'])) {
        $oldPath = str_replace("http://localhost/ConnectHub/backend/uploads/profile_logos/", $uploadDir, $old['profile_logo']);
        if (file_exists($oldPath)) {
            @unlink($oldPath);
        }
    }

    $updateStmt = $pdo->prepare("UPDATE users SET profile_logo = :logo WHERE id = :id");
    $updateStmt->bindValue(':logo', $fileUrl, PDO::PARAM_STR);
    $updateStmt->bindValue(':id', $userId, PDO::PARAM_INT);
    $updateStmt->execute();

    http_response_code(200);
    echo json_encode([
        "status" => "success",
        "message" => "Profile logo updated successfully.",
        "profile_logo" => $fileUrl
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
}
?>