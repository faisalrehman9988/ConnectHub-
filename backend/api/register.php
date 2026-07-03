<?php
// backend/api/register.php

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

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// 🛡️ Centralized dependencies paths
require_once dirname(__DIR__) . '/vendor/autoload.php';
require_once dirname(__DIR__) . '/config/db.php';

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
// Points to your main ConnectHub root folder configuration
loadEnv(dirname(__DIR__, 2) . '/.env'); 

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->name) && !empty($data->email) && !empty($data->phone) && !empty($data->password)) {

    // 1. Standard Server-Side Validation
    if (!filter_var($data->email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "Invalid email format structure."]);
        exit();
    }

    if (!preg_match('/^\+?[0-9]{10,15}$/', $data->phone)) {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "Invalid phone format. Numeric digits only."]);
        exit();
    }

    // 2. 🔒 Block Fake Domains
    $allowedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];
    $emailParts = explode('@', $data->email);
    $userDomain = strtolower(end($emailParts));

    if (!in_array($userDomain, $allowedDomains)) {
        http_response_code(400);
        echo json_encode([
            "status" => "error",
            "message" => "Please use a verified real email provider (Gmail, Yahoo, Outlook, Hotmail)."
        ]);
        exit();
    }

    // 3. Check if user already exists
    $checkQuery = "SELECT id FROM users WHERE email = :email OR phone = :phone LIMIT 1";
    $checkStmt = $pdo->prepare($checkQuery);
    $checkStmt->bindValue(':email', $data->email);
    $checkStmt->bindValue(':phone', $data->phone);
    $checkStmt->execute();

    if ($checkStmt->rowCount() > 0) {
        http_response_code(409);
        echo json_encode(["status" => "error", "message" => "Email or Phone number is already registered."]);
        exit();
    }

    // 4. Clear out old unverified requests
    $clearOldStagingQuery = "DELETE FROM pending_verifications WHERE email = :email";
    $clearOldStagingStmt = $pdo->prepare($clearOldStagingQuery);
    $clearOldStagingStmt->bindValue(':email', $data->email);
    $clearOldStagingStmt->execute();

    // 5. Generate Code
    $verificationCode = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
    $hashedPassword = password_hash($data->password, PASSWORD_BCRYPT);

    // 6. Send real email via Brevo SMTP
    $dispatchSuccess = false;

    if (class_exists('PHPMailer\PHPMailer\PHPMailer')) {
        $mail = new PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host       = 'smtp-relay.brevo.com';
            $mail->SMTPAuth   = true;
            $mail->Username   = 'b0a472001@smtp-brevo.com';
            
            // 🛡️ Reading key securely from environment configuration instead of hardcoding
            $mail->Password   = isset($_ENV['SENDINBLUE_API_KEY']) ? $_ENV['SENDINBLUE_API_KEY'] : '';
            
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port       = 587;

            $mail->setFrom('faisalrehman03494@gmail.com', 'ConnectHub Security');
            $mail->addAddress($data->email, $data->name);

            $mail->isHTML(true);
            $mail->Subject = 'Verify Your ConnectHub Account';
            $mail->Body    = "Your verification code is: <b>" . $verificationCode . "</b>";

            $mail->send();
            $dispatchSuccess = true;
        } catch (Exception $e) {
            error_log("Mail Error: " . $mail->ErrorInfo);
        }
    }

    // Fallback: If email sending fails, still log locally so development doesn't break
    if (!$dispatchSuccess) {
        $logMessage = "[" . date('Y-m-d H:i:s') . "] FAILED to email: " . $data->email . " | Verification Code: " . $verificationCode . PHP_EOL;
        file_put_contents(dirname(__DIR__) . '/sent_emails.log', $logMessage, FILE_APPEND);
    }

    // 7. Save to database staging table (always save, even if email failed, so user can retry)
    $insertQuery = "INSERT INTO pending_verifications (name, email, phone, password, code) VALUES (:name, :email, :phone, :password, :code)";
    $insertStmt = $pdo->prepare($insertQuery);
    $insertStmt->bindValue(':name', $data->name);
    $insertStmt->bindValue(':email', $data->email);
    $insertStmt->bindValue(':phone', $data->phone);
    $insertStmt->bindValue(':password', $hashedPassword);
    $insertStmt->bindValue(':code', $verificationCode);

    if ($insertStmt->execute()) {
        http_response_code(200);
        echo json_encode([
            "status" => $dispatchSuccess ? "success" : "error",
            "message" => $dispatchSuccess
                ? "Verification code sent to your email!"
                : "Could not send email right now. Please try again."
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => "Database staging error."]);
    }

} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Incomplete input parameters provided."]);
}
?>