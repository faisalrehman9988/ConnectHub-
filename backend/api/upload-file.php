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

// Authenticate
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

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "No file uploaded or upload error."]);
    exit();
}

$file = $_FILES['file'];
$originalName = basename($file['name']);
$fileSize = $file['size'];
$fileTmpPath = $file['tmp_name'];

// Max file size: 10MB
$maxSize = 10 * 1024 * 1024;
if ($fileSize > $maxSize) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "File too large. Maximum size is 10MB."]);
    exit();
}

// Allowed extensions mapped to file category
$allowedExtensions = [
    'jpg'  => 'image',
    'jpeg' => 'image',
    'png'  => 'image',
    'gif'  => 'image',
    'webp' => 'image',
    'pdf'  => 'document',
    'doc'  => 'document',
    'docx' => 'document',
    'xls'  => 'document',
    'xlsx' => 'document',
    'txt'  => 'document',
];

$extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

if (!array_key_exists($extension, $allowedExtensions)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "File type not allowed. Allowed: jpg, png, gif, webp, pdf, doc, docx, xls, xlsx, txt"]);
    exit();
}

// Determine file category from extension
$fileType = $allowedExtensions[$extension];

// Create upload directory if it doesn't exist
$uploadDir = dirname(__DIR__) . '/uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// Generate unique filename to prevent conflicts
$extension = pathinfo($originalName, PATHINFO_EXTENSION);
$uniqueName = uniqid('file_', true) . '_' . time() . '.' . $extension;
$destPath = $uploadDir . $uniqueName;

if (!move_uploaded_file($fileTmpPath, $destPath)) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Failed to save file."]);
    exit();
}

// Build public URL
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'];
$fileUrl = $protocol . '://' . $host . '/ConnectHub/backend/uploads/' . $uniqueName;

http_response_code(200);
echo json_encode([
    "status" => "success",
    "file_url" => $fileUrl,
    "file_type" => $fileType,
    "original_name" => $originalName
]);
?>
