<?php
/**
 * logout.php – POST → destruye la sesión PHP en el servidor.
 */

require __DIR__ . '/_common.php';

metodoEs(['POST']);
iniciarSesionPhp();

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();

responder(['ok' => true]);
