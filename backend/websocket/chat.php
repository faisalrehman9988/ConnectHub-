<?php
// backend/websocket/chat.php

use Ratchet\MessageComponentInterface;
use Ratchet\ConnectionInterface;

class Chat implements MessageComponentInterface {
    protected $clients;
    protected $userConnections;
    protected $db; 

    public function __construct() {
        $this->clients = new \SplObjectStorage;
        $this->userConnections = [];
       
       
        $dbPath = dirname(__DIR__) . '/config/db.php';
        
        if (file_exists($dbPath)) {
            // Include file safely
            require_once $dbPath;
            // Capture global $pdo variable established by db.php setup
            $this->db = $pdo; 
        } else {
            echo "❌ ERROR: Database configuration file not found at: " . $dbPath . "\n";
        }
    }

    public function onOpen(ConnectionInterface $conn) {
        $this->clients->attach($conn);
        echo "New connection opened! ({$conn->resourceId})\n";
    }

    public function onMessage(ConnectionInterface $from, $msg) {
        $data = json_decode($msg);

        if (!$data || !isset($data->type)) return;


        // User authentication/binding step over WebSocket routing canvas
        if ($data->type === 'login') {
            if (isset($data->userId)) {
                $this->userConnections[$data->userId] = $from;
                echo "User connected: User ID {$data->userId} assigned to Connection {$from->resourceId}\n";
            }
        } 
        elseif ($data->type === 'chat') {
            // 🟢 FIX 2: Added safety wrapper check to prevent crashes if DB connection fails
            if ($this->db) {
                try {
                   
                    $stmt = $this->db->prepare("INSERT INTO chat_messages (sender_id, receiver_id, message) VALUES (?, ?, ?)");
                    $stmt->execute([
                        $data->senderId, 
                        $data->targetId, // maps to receiver_id
                        $data->text
                    ]);
                } catch (\PDOException $e) {
                    echo "❌ SQL Database Error: " . $e->getMessage() . "\n";
                }
            } else {
                echo "❌ Database context unavailable. Message skipped DB persistence.\n";
            }
            
            // Relay real-time package payload to active recipient connection window instance
            $target = $this->userConnections[$data->targetId] ?? null;
            if ($target) {
                $target->send($msg);
                echo "Message relayed from {$data->senderId} to {$data->targetId}\n";
            } else {
                echo "Recipient {$data->targetId} offline. Message saved to DB only.\n";
            }
        }
    }

    public function onClose(ConnectionInterface $conn) {
        $this->clients->detach($conn);
        foreach ($this->userConnections as $id => $connection) {
            if ($connection === $conn) {
                unset($this->userConnections[$id]);
                echo "User ID {$id} connection closed and wiped cleanly from memory logs.\n";
                break;
            }
        }
    }

    public function onError(ConnectionInterface $conn, \Exception $e) {
        echo "An unexpected error occurred: {$e->getMessage()}\n";
        $conn->close();


        }

        }
