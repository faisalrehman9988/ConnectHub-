<?php
// backend/api/verify-otp.php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/db.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->code)) {
    
    // Look inside staging area for this user's latest record
    $query = "SELECT * FROM pending_verifications WHERE email = :email ORDER BY id DESC LIMIT 1";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':email', $data->email);
    $stmt->execute();
    $pendingUser = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$pendingUser) {
        http_response_code(404);
        echo json_encode(["status" => "error", "message" => "No pending verification record found for this email address."]);
        exit();
    }

    // Validate the user's entry against the database token code
    if ($pendingUser['code'] === $data->code) {
        
        // 🚀 PROMOTION STEP: Write into the official active system users directory
        $insertQuery = "INSERT INTO users (name, email, phone, password, phone_verified, email_verified) VALUES (:name, :email, :phone, :password, 1, 1)";
        $insertStmt = $pdo->prepare($insertQuery);
        $insertStmt->bindValue(':name', $pendingUser['name']);
        $insertStmt->bindValue(':email', $pendingUser['email']);
        $insertStmt->bindValue(':phone', $pendingUser['phone']);
        $insertStmt->bindValue(':password', $pendingUser['password']); // Already hashed from staging script
        
        if ($insertStmt->execute()) {
            
        
            $deleteQuery = "DELETE FROM pending_verifications WHERE email = :email";
            $deleteStmt = $pdo->prepare($deleteQuery);
            $deleteStmt->bindParam(':email', $data->email);
            $deleteStmt->execute();

            http_response_code(200);
            echo json_encode(["status" => "success", "message" => "Account confirmed and created successfully!"]);
        } else {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Failed to create permanent account record."]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "The verification code you entered is invalid."]);
    }

} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Incomplete data input payload fields."]);
}
?>