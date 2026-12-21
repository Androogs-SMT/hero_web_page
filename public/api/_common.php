<?php
/**
 * _common.php – Configuración y helpers compartidos de la API del tarifario.
 * PHP 7.4+ · sin dependencias · todas las respuestas son JSON con no-store.
 */

declare(strict_types=1);

/* ══════════════════ CONFIGURACIÓN ══════════════════ */

/*
 * Usuarios autorizados del panel. Las contraseñas NUNCA van en este archivo:
 * la API lee un mapa {"usuario":"hash-bcrypt"} desde la variable de entorno
 * SUMOTO_ADMIN_USUARIOS o desde admin-usuarios.json en el directorio de datos
 * (fuera de public_html; ver README). Sin configuración válida el login falla.
 */
function adminUsuarios(): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }

    $crudo = [];
    $env = getenv('SUMOTO_ADMIN_USUARIOS');
    if (is_string($env) && trim($env) !== '') {
        $datos = json_decode($env, true);
        $crudo = is_array($datos) ? $datos : [];
    } else {
        $crudo = leerJson(ARCHIVO_ADMIN_USUARIOS, []);
    }

    $usuarios = [];
    foreach ($crudo as $usuario => $hash) {
        $usuario = trim((string) $usuario);
        if ($usuario === '' || !is_string($hash) || trim($hash) === '') {
            continue;
        }
        $usuarios[$usuario] = trim($hash);
    }
    return $cache = $usuarios;
}

const INTENTOS_MAX    = 5;               // fallos antes de bloquear la IP
const BLOQUEO_MINUTOS = 15;              // duración del bloqueo
const SESION_NOMBRE   = 'SUMOTOSESSID';
const CARPETA_DATOS   = 'sumoto-data';   // junto a public_html, fuera del docroot
const ARCHIVO_TARIFARIO = 'tarifario.json';
const ARCHIVO_INTENTOS  = 'intentos-login.json';
const ARCHIVO_ADMIN_USUARIOS = 'admin-usuarios.json';
const LEMA_MAX = 90;

/* ══════════════════ RESPUESTAS JSON ══════════════════ */

function responder(array $datos, int $estado = 200): void
{
    http_response_code($estado);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function responderError(string $mensaje, int $estado = 400): void
{
    responder(['ok' => false, 'error' => $mensaje], $estado);
}

function metodoEs(array $permitidos): void
{
    $metodo = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? ''));
    if (!in_array($metodo, $permitidos, true)) {
        responderError('Método no permitido.', 405);
    }
}

/**
 * Lee el cuerpo de la petición como objeto JSON.
 * Exigir Content-Type application/json bloquea formularios cross-site (CSRF).
 */
function cuerpoJson(): array
{
    $ct = (string) ($_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '');
    if (stripos($ct, 'application/json') === false) {
        responderError('Content-Type debe ser application/json.', 415);
    }
    $raw = file_get_contents('php://input');
    $datos = json_decode(is_string($raw) ? $raw : '', true);
    if (!is_array($datos)) {
        responderError('El cuerpo no es un JSON válido.', 400);
    }
    return $datos;
}

/* ══════════════════ SESIÓN PHP ══════════════════ */

function iniciarSesionPhp(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name(SESION_NOMBRE);
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

/** Exige sesión de administrador; responde 401 si no la hay. */
function requerirSesion(): string
{
    iniciarSesionPhp();
    if (empty($_SESSION['admin_usuario'])) {
        responderError('Sesión expirada o inexistente.', 401);
    }
    return (string) $_SESSION['admin_usuario'];
}

/* ══════════════════ ALMACENAMIENTO ══════════════════
 * Los JSON viven FUERA de public_html en <raíz de la cuenta>/sumoto-data/
 * para que ningún despliegue los toque. Si open_basedir lo impide, se usa
 * api/data/ dentro del docroot, protegida por su propio .htaccess. */

function dirDatos(): string
{
    static $dir = null;
    if ($dir !== null) {
        return $dir;
    }
    $docroot = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
    if ($docroot !== '') {
        $externo = dirname($docroot) . DIRECTORY_SEPARATOR . CARPETA_DATOS;
        if (asegurarDir($externo)) {
            migrarDatosHeredados($externo);
            return $dir = $externo;
        }
    }
    $local = __DIR__ . DIRECTORY_SEPARATOR . 'data';
    asegurarDir($local);
    return $dir = $local;
}

/** Crea el dir si falta y comprueba escritura real (open_basedir). */
function asegurarDir(string $dir): bool
{
    if (!is_dir($dir) && !@mkdir($dir, 0750, true)) {
        return false;
    }
    $prueba = $dir . DIRECTORY_SEPARATOR . '.write-test';
    if (@file_put_contents($prueba, '1') === false) {
        return false;
    }
    @unlink($prueba);
    return true;
}

/**
 * Migración automática: si existe un tarifario.json heredado en la antigua
 * ubicación (api/data/ dentro del docroot) y el destino aún no tiene datos,
 * lo copia la primera vez.
 */
function migrarDatosHeredados(string $destino): void
{
    $nuevo = $destino . DIRECTORY_SEPARATOR . ARCHIVO_TARIFARIO;
    $viejo = __DIR__ . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . ARCHIVO_TARIFARIO;
    if (is_file($nuevo) || !is_file($viejo)) {
        return;
    }
    $previo = json_decode((string) @file_get_contents($viejo), true);
    if (is_array($previo)) {
        @file_put_contents($nuevo, json_encode($previo, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    }
}

function leerJson(string $archivo, array $defecto): array
{
    $ruta = dirDatos() . DIRECTORY_SEPARATOR . $archivo;
    if (!is_file($ruta)) {
        return $defecto;
    }
    $fp = @fopen($ruta, 'rb');
    if (!$fp) {
        return $defecto;
    }
    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    $datos = json_decode(is_string($raw) ? $raw : '', true);
    return is_array($datos) ? $datos : $defecto;
}

function escribirJson(string $archivo, array $datos): bool
{
    $ruta = dirDatos() . DIRECTORY_SEPARATOR . $archivo;
    $fp = @fopen($ruta, 'cb');
    if (!$fp) {
        return false;
    }
    flock($fp, LOCK_EX);
    ftruncate($fp, 0);
    $ok = fwrite($fp, json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) !== false;
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $ok;
}

/* ══════════════════ VALIDACIÓN EN SERVIDOR ══════════════════
 * El cliente nunca es de fiar: aquí se revalidan tipos y rangos. */

function validarSlug($slug): string
{
    $slug = is_string($slug) ? trim($slug) : '';
    if (!preg_match('/^[a-z0-9][a-z0-9-]{0,59}$/', $slug)) {
        responderError('Identificador de vehículo inválido.', 422);
    }
    return $slug;
}

function validarMonto($valor, string $campo): int
{
    if (!is_numeric($valor)) {
        responderError("El campo «{$campo}» debe ser numérico.", 422);
    }
    $n = (int) round((float) $valor);
    if ($n < 0) {
        responderError("El campo «{$campo}» no puede ser negativo.", 422);
    }
    return $n;
}

function validarPorcentaje($valor): float
{
    if (!is_numeric($valor)) {
        responderError('El descuento debe ser numérico.', 422);
    }
    $p = (float) $valor;
    if ($p < 0 || $p > 100) {
        responderError('El descuento debe estar entre 0 y 100.', 422);
    }
    return $p;
}

function recortar(string $texto, int $max): string
{
    $texto = trim($texto);
    if (function_exists('mb_substr')) {
        return mb_substr($texto, 0, $max, 'UTF-8');
    }
    return substr($texto, 0, $max);
}

/**
 * Normaliza un override del tarifario y recalcula el valor derivado
 * `descuento` (en pesos) en el servidor.
 */
function validarOverride(array $in): array
{
    $precio = validarMonto($in['precio'] ?? null, 'precio');
    $bono   = validarMonto($in['bono'] ?? 0, 'bono');
    $pct    = validarPorcentaje($in['descuentoPct'] ?? 0);
    $lema   = isset($in['lema']) && is_string($in['lema']) ? recortar(strip_tags($in['lema']), LEMA_MAX) : '';

    return [
        'precio'       => $precio,
        'bono'         => $bono,
        'descuentoPct' => $pct,
        'descuento'    => (int) round($precio * $pct / 100),
        'lema'         => $lema,
    ];
}

/* ══════════════════ TARIFARIO ══════════════════ */

/** Lee el mapa de overrides y sanea cada entrada. */
function leerTarifario(): array
{
    $crudo = leerJson(ARCHIVO_TARIFARIO, []);
    $mapa = [];
    foreach ($crudo as $slug => $o) {
        if (!is_string($slug) || !preg_match('/^[a-z0-9][a-z0-9-]{0,59}$/', $slug) || !is_array($o)) {
            continue;
        }
        $precio = max(0, (int) round((float) ($o['precio'] ?? 0)));
        $pct    = min(100, max(0, (float) ($o['descuentoPct'] ?? 0)));
        $mapa[$slug] = [
            'precio'       => $precio,
            'bono'         => max(0, (int) round((float) ($o['bono'] ?? 0))),
            'descuentoPct' => $pct,
            'descuento'    => (int) round($precio * $pct / 100),
            'lema'         => isset($o['lema']) && is_string($o['lema']) ? recortar($o['lema'], LEMA_MAX) : '',
        ];
    }
    return $mapa;
}
