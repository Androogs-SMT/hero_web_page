<?php
/**
 * session.php – GET → estado de sesión para el frontend al arrancar.
 * Respuesta pública: solo indica si hay sesión, sin exponer datos.
 */

require __DIR__ . '/_common.php';

metodoEs(['GET']);
iniciarSesionPhp();

responder([
    'ok'          => true,
    'autenticado' => !empty($_SESSION['admin_usuario']),
    'usuario'     => isset($_SESSION['admin_usuario']) ? (string) $_SESSION['admin_usuario'] : null,
]);
