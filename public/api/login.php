<?php
/**
 * login.php – POST {usuario, clave} → crea sesión PHP (cookie HttpOnly).
 * Bloqueo por IP tras INTENTOS_MAX fallos durante BLOQUEO_MINUTOS.
 */

require __DIR__ . '/_common.php';

metodoEs(['POST']);
$in = cuerpoJson();

$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
$intentos = leerJson(ARCHIVO_INTENTOS, []);
$info = $intentos[$ip] ?? ['n' => 0, 'hasta' => 0];

if ((int) ($info['hasta'] ?? 0) > time()) {
    responderError('Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.', 429);
}

$usuario = trim((string) ($in['usuario'] ?? ''));
$clave   = (string) ($in['clave'] ?? '');

// Comparación en tiempo constante del usuario + verify de la clave.
$hash = null;
foreach (adminUsuarios() as $u => $h) {
    if (hash_equals((string) $u, $usuario)) {
        $hash = (string) $h;
        break;
    }
}

if ($hash === null || $hash === '' || !password_verify($clave, $hash)) {
    $info['n'] = (int) ($info['n'] ?? 0) + 1;
    if ($info['n'] >= INTENTOS_MAX) {
        $info = ['n' => 0, 'hasta' => time() + BLOQUEO_MINUTOS * 60];
    }
    $intentos[$ip] = $info;
    escribirJson(ARCHIVO_INTENTOS, $intentos);
    responderError('Usuario o contraseña incorrectos.', 401);
}

// Éxito: limpia el contador de la IP y crea la sesión.
unset($intentos[$ip]);
escribirJson(ARCHIVO_INTENTOS, $intentos);

iniciarSesionPhp();
session_regenerate_id(true);
$_SESSION['admin_usuario'] = $usuario;
$_SESSION['creada'] = time();

responder(['ok' => true, 'usuario' => $usuario]);
