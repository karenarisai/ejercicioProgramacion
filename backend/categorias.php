<?php

declare(strict_types=1);

session_start();
require __DIR__ . '/config.php';

function requireAuth(): void
{
    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'Sesión requerida',
        ]);
        exit;
    }
}

requireAuth();

function sendValidationError(array $errors): void
{
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Validación fallida',
        'errors' => $errors,
    ]);
    exit;
}

function safeStringLength(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function validateCategoryPayload(array $payload, bool $requireId = false): array
{
    $errors = [];
    $data = [];

    if ($requireId) {
        $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if (!$id) {
            $errors['id'] = 'El id es obligatorio';
        } else {
            $data['id'] = $id;
        }
    }

    $nombre = trim((string) ($payload['nombre'] ?? ''));
    if ($nombre === '') {
        $errors['nombre'] = 'El nombre es obligatorio';
    } elseif (safeStringLength($nombre) < 2) {
        $errors['nombre'] = 'El nombre debe tener al menos 2 caracteres';
    } else {
        $data['nombre'] = $nombre;
    }

    $descripcion = trim((string) ($payload['descripcion'] ?? ''));
    if (safeStringLength($descripcion) > 255) {
        $errors['descripcion'] = 'La descripción no puede superar 255 caracteres';
    } else {
        $data['descripcion'] = $descripcion === '' ? null : $descripcion;
    }

    return [$data, $errors];
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query('SELECT id, nombre, descripcion FROM categorias ORDER BY id DESC');
    echo json_encode([
        'success' => true,
        'data' => $stmt->fetchAll(),
    ]);
    exit;
}

$payload = json_decode((string) file_get_contents('php://input'), true) ?? [];

if ($method === 'POST') {
    [$data, $errors] = validateCategoryPayload($payload);
    if ($errors) {
        sendValidationError($errors);
    }

    $stmt = $pdo->prepare('INSERT INTO categorias (nombre, descripcion) VALUES (:nombre, :descripcion)');
    $stmt->execute([
        'nombre' => $data['nombre'],
        'descripcion' => $data['descripcion'],
    ]);

    echo json_encode(['success' => true, 'message' => 'Categoría creada']);
    exit;
}

if ($method === 'PUT') {
    [$data, $errors] = validateCategoryPayload($payload, true);
    if ($errors) {
        sendValidationError($errors);
    }

    $stmt = $pdo->prepare('UPDATE categorias SET nombre = :nombre, descripcion = :descripcion WHERE id = :id');
    $stmt->execute([
        'id' => $data['id'],
        'nombre' => $data['nombre'],
        'descripcion' => $data['descripcion'],
    ]);

    echo json_encode(['success' => true, 'message' => 'Categoría actualizada']);
    exit;
}

if ($method === 'DELETE') {
    $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$id) {
      sendValidationError(['id' => 'El id es obligatorio']);
    }

    $stmt = $pdo->prepare('DELETE FROM categorias WHERE id = :id');
    $stmt->execute(['id' => $id]);

    echo json_encode(['success' => true, 'message' => 'Categoría eliminada']);
    exit;
}

http_response_code(405);
echo json_encode([
    'success' => false,
    'message' => 'Método no permitido',
]);
