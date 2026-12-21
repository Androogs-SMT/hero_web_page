/**
 * TARIFARIO ADMINISTRABLE – SUMOTO S.A.  (modo dual)
 * ------------------------------------------------------------------
 * MODO SERVIDOR (producción con PHP en /api/*):
 *   · GET  /api/tarifario.php al arrancar → mapa de overrides para TODOS.
 *   · PUT  /api/tarifario.php             → guarda una moto (requiere sesión).
 *   · DELETE /api/tarifario.php           → quita una moto o restablece todo.
 *
 * MODO LOCAL (dev, preview u hosting sin PHP):
 *   · si la API no responde JSON, todo funciona contra localStorage
 *     (clave `sumoto-tarifario-v1`) exactamente como antes.
 *
 * Estructura por vehículo (clave = slug):
 *   { precio, bono, descuentoPct, lema }
 *   · precio COP ≥ 0 · bono COP (0 = sin bono) · descuentoPct 0–100 · lema ≤ 90
 */

const STORAGE_KEY = 'sumoto-tarifario-v1'
const API = '/api/tarifario.php'

let MODO = 'local'       // 'local' | 'servidor'
let mapaServidor = null  // mapa vigente cuando MODO === 'servidor'

/** En qué modo está persistiendo el panel ('servidor' | 'local'). */
export const modoTarifario = () => MODO

/* ---------- validación y sanitización de entradas ---------- */

/** Convierte a número entero ≥ 0; si no es válido devuelve `fallback`. */
const aMonto = (valor, fallback = 0) => {
  const n = Math.round(Number(valor))
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

/** Porcentaje válido: número entre 0 y 100. */
const aPorcentaje = (valor) => {
  const n = Number(valor)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

/** Normaliza un mapa recibido (del servidor o de localStorage). */
const normalizarMapa = (crudo) => {
  const mapa = {}
  if (!crudo || typeof crudo !== 'object') return mapa
  for (const [slug, o] of Object.entries(crudo)) {
    if (!o || typeof o !== 'object') continue
    mapa[slug] = {
      precio: aMonto(o.precio, 0),
      bono: aMonto(o.bono, 0),
      descuentoPct: aPorcentaje(o.descuentoPct),
      lema: typeof o.lema === 'string' ? o.lema : '',
    }
  }
  return mapa
}

const esJsonOk = (res) =>
  res.ok && (res.headers.get('content-type') || '').includes('application/json')

/* ---------- carga inicial (llamar una vez, antes del primer render) ---------- */

/**
 * Intenta leer el tarifario del servidor. Si la API responde → modo
 * 'servidor' y el sitio muestra esos datos a todos los visitantes.
 * Si no hay API → modo 'local' con localStorage.
 * Después de llamarla, invocar aplicarTarifarioEnCatalogo() de motos.js.
 */
export async function iniciarTarifario() {
  try {
    const res = await fetch(API, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
    if (esJsonOk(res)) {
      const cuerpo = await res.json()
      mapaServidor = normalizarMapa(cuerpo.datos || cuerpo)
      MODO = 'servidor'
    }
  } catch {
    // Sin API (dev local, hosting sin PHP): sigue en modo navegador.
  }
}

/* ---------- lectura ---------- */

/** Mapa de overrides guardado en localStorage (siempre modo local). */
export function leerLocal() {
  try {
    const crudo = window.localStorage.getItem(STORAGE_KEY)
    if (!crudo) return {}
    const datos = JSON.parse(crudo)
    return datos && typeof datos === 'object' ? datos : {}
  } catch {
    return {}
  }
}

const escribirLocal = (mapa) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mapa))
  } catch (error) {
    console.error('No se pudo guardar el tarifario en este navegador.', error)
  }
}

/** Mapa vigente según el modo: servidor si hay API, localStorage si no. */
export function cargarTarifario() {
  return MODO === 'servidor' ? mapaServidor || {} : leerLocal()
}

/** Borra SOLO la copia en localStorage (tras migrarla al servidor). */
export function limpiarDatosLocales() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch { /* nada que borrar */ }
}

/* ---------- escritura (async, usada por el panel) ---------- */

/** Lanza error con e.codigo === 'sesion' cuando el servidor responde 401. */
const errorSesion = () => {
  const e = new Error('La sesión expiró. Vuelve a ingresar.')
  e.codigo = 'sesion'
  return e
}

const mutarApi = async (metodo, cuerpo) => {
  const res = await fetch(API, {
    method: metodo,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  if (res.status === 401) throw errorSesion()
  const datos = await res.json().catch(() => ({}))
  if (!res.ok || datos.ok === false) {
    throw new Error(datos.error || 'El servidor rechazó los cambios.')
  }
  mapaServidor = normalizarMapa(datos.datos)
}

/** Guarda/actualiza el override de una moto. */
export async function guardarOverride(slug, override) {
  const limpio = normalizarMapa({ [slug]: override })[slug]
  if (MODO === 'servidor') {
    await mutarApi('PUT', { slug, ...limpio })
    return
  }
  const mapa = leerLocal()
  mapa[slug] = limpio
  escribirLocal(mapa)
}

/** Quita el override de una moto (`slug`) o restablece todo (`null`). */
export async function borrarOverride(slug = null) {
  if (MODO === 'servidor') {
    await mutarApi('DELETE', slug ? { slug } : {})
    return
  }
  if (slug) {
    const mapa = leerLocal()
    delete mapa[slug]
    escribirLocal(mapa)
  } else {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch { /* nada que borrar */ }
  }
}

/* ---------- aplicación sobre el catálogo ---------- */

/**
 * Aplica los overrides vigentes sobre el array de motos EN CALIENTE.
 * `base` es la foto de valores originales tomada en motos.js.
 * Se muta el array a propósito: todos los componentes que importan MOTOS
 * ven los valores actualizados sin cambiar su código.
 */
export function aplicarTarifario(motos, base) {
  const overrides = cargarTarifario()
  for (const m of motos) {
    const b = base[m.slug] || {}
    const o = overrides[m.slug]
    const tiene = o && typeof o === 'object'

    m.precio = tiene ? aMonto(o.precio, b.precio) : b.precio
    m.bono = tiene ? aMonto(o.bono, b.bono) : b.bono
    m.descuentoPct = tiene ? aPorcentaje(o.descuentoPct) : 0
    m.descuento = Math.round((m.precio * m.descuentoPct) / 100)
    m.lema = tiene && typeof o.lema === 'string' && o.lema.trim() ? o.lema.trim() : b.lema
  }
}
