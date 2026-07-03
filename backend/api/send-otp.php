<?php
// backend/api/send-otp.php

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

require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../config/db.php';

// 🛡️ Safe Environment Variable Loader
function loadEnv($path) {
    if (!file_exists($path)) return;
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        list($name, $value) = explode('=', $line, 2);
        $_ENV[trim($name)] = trim($value, '"\' ');
    }
}
// Points up two levels out of backend/api/ to find the root .env
loadEnv(__DIR__ . '/../../.env'); 

use Twilio\Rest\Client;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method Not Allowed."]);
    exit();
}

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->phone) && !empty($data->email)) {
    
    // 🔑 Define your main admin identifier details here
    $adminPhone = "03095054011"; 
    $adminPhoneInternational = "+923095054011";

    if ($data->phone === $adminPhone || $data->phone === $adminPhoneInternational) {
        // ==========================================
        // 📱 PATH A: TWILIO FLOW FOR ADMIN
        // ==========================================
        
        // Fetch securely from environment variables
        $sid        = $_ENV['TWILIO_SID'] ?? ''; 
        $token      = $_ENV['TWILIO_TOKEN'] ?? ''; 
        $verify_sid = $_ENV['TWILIO_VERIFY_SID'] ?? ''; 

        if (empty($sid) || empty($token) || empty($verify_sid)) {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Missing Twilio configuration on the server environment."]);
            exit();
        }

        try {
            $twilio = new Client($sid, $token);
            
            // Format phone to international structure for Twilio API request
            $formattedPhone = (substr($data->phone, 0, 1) === '0') ? "+92" . substr($data->phone, 1) : $data->phone;

            $verification = $twilio->verify->v2->services($verify_sid)
                                               ->verifications
                                               ->create($formattedPhone, "sms");

            if ($verification->status === "pending") {
                http_response_code(200);
                echo json_encode([
                    "status" => "success", 
                    "type" => "twilio",
                    "message" => "OTP verification dispatch request complete via Twilio."
                ]);
            } else {
                http_response_code(500);
                echo json_encode(["status" => "error", "message" => "Twilio side request accepted but pending flag returned false."]);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Twilio API Failure: " . $e->getMessage()]);
        }

    } else {
        // ==========================================
        // 📧 PATH B: EMAIL CODE FLOW FOR NEW USERS
        // ==========================================
        
        // Generate a random 6-digit numeric verification code
        $sixDigitCode = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);

        // Update database record with the code attached to their email
        $updateQuery = "UPDATE users SET verification_code = :code WHERE email = :email";
        $updateStmt = $pdo->prepare($updateQuery);
        $updateStmt->bindParam(':code', $sixDigitCode);
        $updateStmt->bindParam(':email', $data->email);

        if ($updateStmt->execute()) {
            http_response_code(200);
            echo json_encode([
                "status" => "success",
                "type" => "email",
                "message" => "Email verification code generated successfully!",
                "debug_code" => $sixDigitCode // New users can see this on screen to pass the page instantly
            ]);
        } else {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Database save operation encountered an issue."]);
        }
    }

} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Incomplete request parameters. Phone and Email required."]);
}
?>