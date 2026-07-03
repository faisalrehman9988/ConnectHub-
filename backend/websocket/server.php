<?php
// Force PHP to look for the autoload file in the same folder as this script
require_once __DIR__ . '/vendor/autoload.php';

// Include your chat logic
require_once __DIR__ . '/chat.php';

use Ratchet\Server\IoServer;
use Ratchet\Http\HttpServer;
use Ratchet\WebSocket\WsServer;

// Now that the autoloader is correctly linked, this class will be found
$server = IoServer::factory(
    new HttpServer(
        new WsServer(
            new Chat()
        )
    ),
    8080
);

echo "🚀 WebSocket Server running on port 8080...\n";
$server->run();