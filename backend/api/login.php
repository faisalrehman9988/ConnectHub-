<?php
// backend/api/login.php

// 1. Enable error reporting so we can trace any issues instantly
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// 2. Load your Composer dependencies (Crucial for Firebase\JWT\JWT to run)
require_once __DIR__ . '/../vendor/autoload.php'; 
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// 3. CORS Configuration Headers
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS"); 
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Handle preflight OPTIONS requests from React
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 🟢 FIX: Include your database connection file securely (Adjust path if needed)
require_once __DIR__ . '/../config/db.php'; 

// 4. Capture and parse incoming data format safely
$content = file_get_contents("php://input");
$decodedData = json_decode($content, true); // Decode as associative array

// Read parameters cleanly with fallbacks to avoid PHP Notice warnings
$email = isset($decodedData['email']) ? trim($decodedData['email']) : '';
$password = isset($decodedData['password']) ? trim($decodedData['password']) : '';

// Fallback for traditional Postman Form-Data submissions
if (empty($email) && empty($password)) {
    $email = isset($_POST['email']) ? trim($_POST['email']) : '';
    $password = isset($_POST['password']) ? trim($_POST['password']) : '';
}

// 5. Authenticate credentials validation check
if (!empty($email) && !empty($password)) {
    
    try {
        // Look up user by email
        $query = "SELECT id, name, email, password, phone_verified FROM users WHERE email = :email LIMIT 1";
        $stmt = $pdo->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->execute();
        
        if ($stmt->rowCount() === 1) {
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Verify the password match
            if (password_verify($password, $user['password'])) {
                
                // SECURITY CHECK: Block user if phone number isn't verified
                if ((int)$user['phone_verified'] !== 1) {
                    http_response_code(403);
                    echo json_encode([
                        "status" => "error", 
                        "message" => "Your phone number has not been verified yet. Please complete OTP verification to login."
                    ]);
                    exit();
                }
                
                $secret_key = "ConnectHub_Super_Secret_JWT_Key_2026";
                
                // Build the token configuration payload
                $payload = [
                    "iss" => "localhost",
                    "aud" => "localhost",
                    "iat" => time(),
                    "exp" => time() + (3600 * 24), // 24 Hours validity
                    "data" => [
                        "id" => $user['id'],
                        "name" => $user['name'],
                        "email" => $user['email']
                    ]
                ];

                // Encode and generate the JWT token string
                $jwt = JWT::encode($payload, $secret_key, 'HS256');

                http_response_code(200);
                echo json_encode([
                    "status" => "success",
                    "message" => "Login successful!",
                    "token" => $jwt,
                    "user" => [
                        "id" => $user['id'],
                        "name" => $user['name'],
                        "email" => $user['email']
                    ]
                ]);
                
            } else {
                http_response_code(401);
                echo json_encode(["status" => "error", "message" => "Invalid password."]);
            }
        } else {
            http_response_code(404);
            echo json_encode(["status" => "error", "message" => "User not found."]);
        }

    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => "JWT Error: " . $e->getMessage()]);
    }

} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Incomplete credentials. Email and password are required."]);
}
?>