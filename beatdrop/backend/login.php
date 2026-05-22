<?php
require 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

if ($email === '' || $password === '') {
    echo json_encode(['ok' => false, 'error' => 'Faltan datos']);
    exit;
}

$stmt = $conn->prepare('SELECT id, nombre, email, password FROM usuarios WHERE email = ?');

if (!$stmt) {
    echo json_encode(['ok' => false, 'error' => 'Error preparando el login']);
    exit;
}

$stmt->bind_param('s', $email);
$stmt->execute();
$result = $stmt->get_result();

if ($row = $result->fetch_assoc()) {
    if (password_verify($password, $row['password'])) {
        echo json_encode([
            'ok' => true,
            'id' => $row['id'],
            'nombre' => $row['nombre'],
            'email' => $row['email']
        ]);
    } else {
        echo json_encode(['ok' => false, 'error' => 'Contrasena incorrecta']);
    }
} else {
    echo json_encode(['ok' => false, 'error' => 'Usuario no encontrado']);
}
?>
