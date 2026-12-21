<?php
/**
 * tarifario.php – Persistencia del tarifario en el servidor.
 *
 *   GET    → público: devuelve {ok, datos:{slug:override}} (lo lee el sitio al arrancar)
 *   PUT    → protegido: {slug, precio, bono, descuentoPct, lema} crea/actualiza UNA moto
 *   DELETE → protegido: {slug} elimina una moto; {} (sin slug) restablece todo
 *
 * La seguridad real vive aquí: sin sesión válida el PUT/DELETE responde 401.
 * El guard de rutas del frontend es solo UX.
 */

require __DIR__ . '/_common.php';

$metodo = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? ''));

// ── GET público ─────────────────────────────────────────────
if ($metodo === 'GET') {
    responder(['ok' => true, 'datos' => leerTarifario()]);
}

// ── Escrituras: exigen sesión ───────────────────────────────
requerirSesion();

if ($metodo === 'PUT') {
    $in = cuerpoJson();
    $slug = validarSlug($in['slug'] ?? null);
    $mapa = leerTarifario();
    $mapa[$slug] = validarOverride($in);
    if (!escribirJson(ARCHIVO_TARIFARIO, $mapa)) {
        responderError('No se pudo escribir el tarifario en el servidor.', 500);
    }
    responder(['ok' => true, 'datos' => $mapa]);
}

if ($metodo === 'DELETE') {
    $in = cuerpoJson();
    if (!empty($in['slug'])) {
        $mapa = leerTarifario();
        unset($mapa[validarSlug($in['slug'])]);
    } else {
        $mapa = [];
    }
    if (!escribirJson(ARCHIVO_TARIFARIO, $mapa)) {
        responderError('No se pudo escribir el tarifario en el servidor.', 500);
    }
    responder(['ok' => true, 'datos' => $mapa]);
}

responderError('Método no permitido.', 405);
