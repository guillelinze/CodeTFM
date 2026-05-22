<?php
mysqli_report(MYSQLI_REPORT_OFF);

$host = 'localhost';
$db   = 'beatdrop';
$user = 'root';
$pass = '';

header('Content-Type: application/json');

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    die(json_encode(['ok' => false, 'error' => 'Error de conexion con la base de datos']));
}

mysqli_set_charset($conn, 'utf8mb4');
?>
