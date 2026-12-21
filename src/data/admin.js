/**
 * AUTENTICACIÓN DEL PANEL – SUMOTO S.A.  (modo dual)
 * ------------------------------------------------------------------
 * MODO SERVIDOR (producción con PHP en /api/*):
 *   · La contraseña vive SOLO en el servidor (hash en api/_common.php).
 *   · POST /api/login.php crea una sesión PHP (cookie HttpOnly+SameSite=Lax).
 *   · GET /api/session.php confirma la sesión al arrancar la app.
 *   · POST /api/logout.php la destruye.
 *   · Si un PUT devuelve 401, el panel marca la sesión como expirada.
 *
 * MODO LOCAL (dev, preview u hosting sin PHP):
 *   · Fallback simulado con sessionStorage y credenciales por variables
 *     de entorno (ver .env.example). NO es seguridad real: el guard de
 *     ruta es solo UX — sin API no hay nada que proteger del otro lado.
 *
 * `verificarSesion()` decide el modo una sola vez desde main.jsx,
 * antes del primer render.
 */

const API = {
  login: '/api/login.php',
  logout: '/api/logout.php',
  session: '/api/session.php',
}

let MODO = 'local'          // 'local' | 'servidor'
let authServidor = false    // flag en memoria de la sesión PHP (la cookie no se lee desde JS)

/** Modo de autenticación activo ('servidor' | 'local'). */
export const modoAuth = () => MODO

/* ---------- detección al arrancar ---------- */

/**
 * Consulta /api/session.php. Si responde JSON → el sitio corre con API PHP
 * y el flag `authServidor` refleja la sesión real. Si no → modo local.
 */
export async function verificarSesion() {
  try {
    const res = await fetch(API.session, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const datos = await res.json()
      MODO = 'servidor'
      authServidor = !!datos.autenticado
      return
    }
  } catch {
    // Sin API disponible: modo local.
  }
  MODO = 'local'
}

/* ---------- estado de sesión ---------- */

/** Marca la sesión como caída cuando una mutación responde 401. */
export function marcarSesionExpirada() {
  authServidor = false
}

/** ¿Hay sesión activa? Síncrono para el guard de ruta (solo UX). */
export function sesionActiva() {
  return MODO === 'servidor' ? authServidor : leerSesionLocal() !== null
}

/* ---------- login ---------- */

/**
 * Valida credenciales. Devuelve { ok:true } o { ok:false, error }.
 * En modo servidor la verificación la hace PHP (hash, bloqueo por IP);
 * en modo local se comparan las variables de entorno como simulación.
 */
export async function iniciarSesion(usuario, clave) {
  if (MODO === 'servidor') {
    try {
      const res = await fetch(API.login, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          usuario: String(usuario || '').trim(),
          clave: String(clave || ''),
        }),
      })
      const datos = await res.json().catch(() => ({}))
      if (res.ok && datos.ok) {
        authServidor = true
        return { ok: true }
      }
      return { ok: false, error: datos.error || 'Usuario o contraseña incorrectos.' }
    } catch {
      return { ok: false, error: 'No se pudo contactar al servidor. Inténtalo de nuevo.' }
    }
  }

  // ── Modo local (simulación, solo desarrollo/preview) ──
  return new Promise((resolve) => {
    setTimeout(() => {
      const u = String(usuario || '').trim()
      const c = String(clave || '')
      const encontrado = USUARIOS_LOCALES.some((x) => x.usuario === u && x.clave === c)
      if (encontrado) {
        guardarSesionLocal(u)
        resolve({ ok: true })
      } else {
        resolve({ ok: false, error: 'Usuario o contraseña incorrectos.' })
      }
    }, 600)
  })
}

/* ---------- logout ---------- */

/** Destruye la sesión (servidor o local). */
export async function cerrarSesion() {
  if (MODO === 'servidor') {
    authServidor = false
    try {
      await fetch(API.logout, { method: 'POST', credentials: 'same-origin' })
    } catch { /* aunque falle la red, la sesión local ya quedó cerrada */ }
    return
  }
  try {
    window.sessionStorage.removeItem(SESION_KEY)
  } catch { /* sessionStorage no disponible: nada que borrar */ }
}

/* ═══════════ modo local (fallback sin backend) ═══════════
 * Credenciales por variables de entorno (ver .env.example). Si faltan,
 * el modo local no permite ingresar. */

const USUARIO_LOCAL = String(import.meta.env.VITE_ADMIN_USER || '').trim()
const CLAVE_LOCAL = String(import.meta.env.VITE_ADMIN_PASSWORD || '')
const USUARIOS_LOCALES = USUARIO_LOCAL !== '' && CLAVE_LOCAL !== ''
  ? [{ usuario: USUARIO_LOCAL, clave: CLAVE_LOCAL }]
  : []
const SESION_KEY = 'sumoto-admin-sesion'
const DURACION_MS = 4 * 60 * 60 * 1000 // 4 horas

const leerSesionLocal = () => {
  try {
    const cruda = window.sessionStorage.getItem(SESION_KEY)
    if (!cruda) return null
    const sesion = JSON.parse(cruda)
    if (!sesion?.token || !sesion?.expira || sesion.expira < Date.now()) return null
    return sesion
  } catch {
    return null
  }
}

const guardarSesionLocal = (usuario) => {
  const sesion = {
    token: window.crypto?.randomUUID?.() || String(Date.now()),
    usuario,
    expira: Date.now() + DURACION_MS,
  }
  window.sessionStorage.setItem(SESION_KEY, JSON.stringify(sesion))
}
