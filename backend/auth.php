<?php

declare(strict_types=1);

session_start();
require __DIR__ . '/config.php';

$payload = json_decode((string) file_get_contents('php://input'), true) ?? [];
$username = trim((string) ($payload['username'] ?? ''));
$password = (string) ($payload['password'] ?? '');

if ($username === '' || $password === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Usuario y contraseña son obligatorios',
    ]);
    exit;
}

$stmt = $pdo->prepare('SELECT id, username, password_hash FROM usuarios WHERE username = :username LIMIT 1');
$stmt->execute(['username' => $username]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, (string) $user['password_hash'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Credenciales inválidas',
    ]);
    exit;
}

$_SESSION['user_id'] = (int) $user['id'];
$_SESSION['username'] = (string) $user['username'];
session_regenerate_id(true);

echo json_encode([
    'success' => true,
    'message' => 'Autenticación correcta',
]);
