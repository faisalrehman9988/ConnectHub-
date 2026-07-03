<?php

require_once __DIR__ . '/../vendor/autoload.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

function authenticate_request() {
    $headers = getallheaders();
    
    $authHeader = '';
    if (isset($headers['Authorization'])) {
        $authHeader = $headers['Authorization'];
    } elseif (isset($headers['authorization'])) {
        $authHeader = $headers['authorization'];
    } elseif (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $authHeader = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    }

    if (empty($authHeader)) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Access Denied. Token missing."]);
        exit();
    }

    try {
        $token = str_replace('Bearer ', '', $authHeader);
        $secret_key = "ConnectHub_Super_Secret_JWT_Key_2026";
        $decoded = JWT::decode($token, new Key($secret_key, 'HS256'));
        return $decoded->data;

    } catch (Exception $e) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Access Denied. Invalid or expired token: " . $e->getMessage()]);
        exit();
    }
}
?>