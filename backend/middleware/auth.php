<?php
// backend/middleware/auth.php

require_once __DIR__ . '/../vendor/autoload.php';
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

function authenticateUser() {
    // 1. Look for the Authorization header
    $headers = getallheaders();
    $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : '';

    if (empty($authHeader)) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Access denied. Token missing."]);
        exit();
    }

    try {
        // 2. Remove "Bearer " prefix from the token string
        $token = str_replace("Bearer ", "", $authHeader);
        
        // 3. Decode the token using your exact same secret key
        $secret_key = "ConnectHub_Super_Secret_JWT_Key_2026";
        $decoded = JWT::decode($token, new Key($secret_key, 'HS256'));
        
        // 4. Return the user data saved inside the token
        return (array) $decoded->data;

    } catch (Exception $e) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Invalid or expired token."]);
        exit();
    }
}
?>