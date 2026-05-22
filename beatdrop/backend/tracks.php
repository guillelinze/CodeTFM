<?php
require 'config.php';

$conn->query("ALTER TABLE tracks ADD COLUMN IF NOT EXISTS audio_path VARCHAR(255) NULL AFTER descripcion");
$conn->query("ALTER TABLE tracks ADD COLUMN IF NOT EXISTS audio_filename VARCHAR(255) NULL AFTER audio_path");

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $isMultipart = strpos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') !== false;
    $data = $isMultipart ? $_POST : json_decode(file_get_contents('php://input'), true);

    $usuario_id = (int)($data['usuario_id'] ?? 0);
    $titulo = trim($data['titulo'] ?? '');
    $genero = trim($data['genero'] ?? '');
    $bpm = isset($data['bpm']) && $data['bpm'] !== '' ? (int)$data['bpm'] : null;
    $descripcion = trim($data['descripcion'] ?? '');
    $audioPath = null;
    $audioFilename = null;

    if ($usuario_id <= 0 || $titulo === '' || $genero === '') {
        echo json_encode(['ok' => false, 'error' => 'Usuario, titulo y genero son obligatorios']);
        exit;
    }

    if (!$isMultipart || !isset($_FILES['audio']) || $_FILES['audio']['error'] === UPLOAD_ERR_NO_FILE) {
        echo json_encode(['ok' => false, 'error' => 'Debes adjuntar un archivo MP3 o WAV']);
        exit;
    }

    if ($_FILES['audio']['error'] !== UPLOAD_ERR_OK) {
        echo json_encode(['ok' => false, 'error' => 'Error al subir el audio. Revisa el tamano maximo permitido por PHP']);
        exit;
    }

    $originalName = $_FILES['audio']['name'];
    $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    $allowedExtensions = ['mp3', 'wav'];

    if (!in_array($extension, $allowedExtensions, true)) {
        echo json_encode(['ok' => false, 'error' => 'Solo se permiten archivos MP3 o WAV']);
        exit;
    }

    $maxBytes = 50 * 1024 * 1024;
    if ($_FILES['audio']['size'] > $maxBytes) {
        echo json_encode(['ok' => false, 'error' => 'El audio no puede superar 50MB']);
        exit;
    }

    $uploadDir = dirname(__DIR__) . '/uploads/audio';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true)) {
        echo json_encode(['ok' => false, 'error' => 'No se pudo crear la carpeta de audios']);
        exit;
    }

    $safeName = 'track_' . $usuario_id . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extension;
    $targetPath = $uploadDir . '/' . $safeName;

    if (!move_uploaded_file($_FILES['audio']['tmp_name'], $targetPath)) {
        echo json_encode(['ok' => false, 'error' => 'No se pudo guardar el archivo de audio']);
        exit;
    }

    $audioPath = 'uploads/audio/' . $safeName;
    $audioFilename = $originalName;

    $stmt = $conn->prepare(
        'INSERT INTO tracks (usuario_id, titulo, genero, bpm, descripcion, audio_path, audio_filename)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    if (!$stmt) {
        echo json_encode(['ok' => false, 'error' => 'Error preparando el guardado del track']);
        exit;
    }

    $stmt->bind_param('ississs', $usuario_id, $titulo, $genero, $bpm, $descripcion, $audioPath, $audioFilename);

    if ($stmt->execute()) {
        echo json_encode(['ok' => true, 'id' => $stmt->insert_id, 'audio_path' => $audioPath]);
    } else {
        echo json_encode(['ok' => false, 'error' => 'Error al guardar el track']);
    }

    exit;
}

if ($method === 'GET') {
    $sql = "SELECT
              t.id,
              t.usuario_id,
              t.titulo,
              t.genero,
              t.bpm,
              t.descripcion,
              t.audio_path,
              t.audio_filename,
              t.created_at,
              u.nombre AS dj_nombre,
              COUNT(l.id) AS likes
            FROM tracks t
            JOIN usuarios u ON t.usuario_id = u.id
            LEFT JOIN likes l ON l.track_id = t.id
            GROUP BY
              t.id,
              t.usuario_id,
              t.titulo,
              t.genero,
              t.bpm,
              t.descripcion,
              t.audio_path,
              t.audio_filename,
              t.created_at,
              u.nombre
            ORDER BY t.created_at DESC";

    $result = $conn->query($sql);
    $tracks = [];

    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $tracks[] = $row;
        }
    }

    echo json_encode(['ok' => true, 'tracks' => $tracks]);
    exit;
}

echo json_encode(['ok' => false, 'error' => 'Metodo no permitido']);
?>
