<?php

declare(strict_types=1);

session_start();
require __DIR__ . '/config.php';

if (empty($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Sesión requerida',
    ]);
    exit;
}

echo json_encode([
    'success' => true,
    'data' => [
        'user_id' => (int) $_SESSION['user_id'],
        'username' => (string) $_SESSION['username'],
    ],
]);
