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

function validateProductPayload(PDO $pdo, array $payload, bool $requireId = false): array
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

    $precio = $payload['precio'] ?? null;
    if ($precio === null || $precio === '') {
        $errors['precio'] = 'El precio es obligatorio';
    } elseif (!is_numeric($precio) || (float) $precio < 1) {
        $errors['precio'] = 'El precio debe ser un número mayor o igual a 1';
    } else {
        $data['precio'] = (float) $precio;
    }

    $categoriaId = filter_var($payload['categoria_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$categoriaId) {
        $errors['categoria_id'] = 'La categoría es obligatoria';
    } else {
        $stmt = $pdo->prepare('SELECT id FROM categorias WHERE id = :id');
        $stmt->execute(['id' => $categoriaId]);
        if (!$stmt->fetch()) {
            $errors['categoria_id'] = 'La categoría seleccionada no existe';
        } else {
            $data['categoria_id'] = $categoriaId;
        }
    }

    return [$data, $errors];
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $sql = 'SELECT p.id, p.nombre, p.precio, p.categoria_id, c.nombre AS categoria_nombre
            FROM productos p
            LEFT JOIN categorias c ON c.id = p.categoria_id
            ORDER BY p.id DESC';
    $stmt = $pdo->query($sql);

    echo json_encode([
        'success' => true,
        'data' => $stmt->fetchAll(),
    ]);
    exit;
}

$payload = json_decode((string) file_get_contents('php://input'), true) ?? [];

if ($method === 'POST') {
    [$data, $errors] = validateProductPayload($pdo, $payload);
    if ($errors) {
        sendValidationError($errors);
    }

    $stmt = $pdo->prepare('INSERT INTO productos (nombre, precio, categoria_id) VALUES (:nombre, :precio, :categoria_id)');
    $stmt->execute([
        'nombre' => $data['nombre'],
        'precio' => $data['precio'],
        'categoria_id' => $data['categoria_id'],
    ]);

    echo json_encode(['success' => true, 'message' => 'Producto creado']);
    exit;
}

if ($method === 'PUT') {
    [$data, $errors] = validateProductPayload($pdo, $payload, true);
    if ($errors) {
        sendValidationError($errors);
    }

    $stmt = $pdo->prepare('UPDATE productos SET nombre = :nombre, precio = :precio, categoria_id = :categoria_id WHERE id = :id');
    $stmt->execute([
        'id' => $data['id'],
        'nombre' => $data['nombre'],
        'precio' => $data['precio'],
        'categoria_id' => $data['categoria_id'],
    ]);

    echo json_encode(['success' => true, 'message' => 'Producto actualizado']);
    exit;
}

if ($method === 'DELETE') {
    $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$id) {
        sendValidationError(['id' => 'El id es obligatorio']);
    }

    $stmt = $pdo->prepare('DELETE FROM productos WHERE id = :id');
    $stmt->execute(['id' => $id]);

    echo json_encode(['success' => true, 'message' => 'Producto eliminado']);
    exit;
}

http_response_code(405);
echo json_encode([
    'success' => false,
    'message' => 'Método no permitido',
]);
