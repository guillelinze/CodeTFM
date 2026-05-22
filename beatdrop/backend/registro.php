<?php
require 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

$nombre = trim($data['nombre'] ?? '');
$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

if ($nombre === '' || $email === '' || $password === '') {
    echo json_encode(['ok' => false, 'error' => 'Faltan datos']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['ok' => false, 'error' => 'Email no valido']);
    exit;
}

$hashed = password_hash($password, PASSWORD_DEFAULT);
$stmt = $conn->prepare('INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)');

if (!$stmt) {
    echo json_encode(['ok' => false, 'error' => 'Error preparando el registro']);
    exit;
}

$stmt->bind_param('sss', $nombre, $email, $hashed);

if ($stmt->execute()) {
    echo json_encode([
        'ok' => true,
        'id' => $stmt->insert_id,
        'nombre' => $nombre,
        'email' => $email
    ]);
    exit;
}

if ($stmt->errno === 1062 || $conn->errno === 1062) {
    echo json_encode([
        'ok' => false,
        'error' => 'Email ya registrado. Pulsa ENTRAR para iniciar sesion.'
    ]);
    exit;
}

echo json_encode(['ok' => false, 'error' => 'No se pudo crear la cuenta']);
?>
