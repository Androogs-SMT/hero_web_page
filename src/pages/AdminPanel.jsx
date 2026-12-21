import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { IconCheck, IconLogout, IconSearch } from '../components/Icons.jsx'
import {
  MOTOS, CATEGORIAS, BASE_TARIFARIO, aplicarTarifarioEnCatalogo,
  getCategoria, img, cop,
} from '../data/motos.js'
import {
  modoTarifario, guardarOverride, borrarOverride, leerLocal,
  cargarTarifario, limpiarDatosLocales,
} from '../data/tarifario.js'
import { cerrarSesion, marcarSesionExpirada } from '../data/admin.js'

/* ---------- utilidades de la página ---------- */

/** Estado inicial de cada formulario a partir del catálogo actual. */
const estadoInicial = () =>
  Object.fromEntries(
    MOTOS.map((m) => [
      m.slug,
      {
        precio: String(m.precio),
        lema: m.lema,
        tieneBono: (m.bono || 0) > 0,
        bono: m.bono > 0 ? String(m.bono) : '',
        tieneDescuento: (m.descuentoPct || 0) > 0,
        descuentoPct: m.descuentoPct > 0 ? String(m.descuentoPct) : '',
      },
    ])
  )

const aNum = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : NaN
}

/** Descuento en pesos según el formulario. */
const descuentoDe = (f) => {
  const precio = aNum(f.precio)
  const pct = f.tieneDescuento ? aNum(f.descuentoPct) : 0
  if (!Number.isFinite(precio) || precio < 0 || !Number.isFinite(pct)) return 0
  return Math.round((precio * Math.min(100, Math.max(0, pct))) / 100)
}

/** Bono en pesos según el formulario. */
const bonoDe = (f) => {
  const b = f.tieneBono ? aNum(f.bono) : 0
  return Number.isFinite(b) && b > 0 ? Math.round(b) : 0
}

/** Precio final calculado: precio base − descuento − bono (mínimo $0). */
const precioFinalDe = (f) => {
  const precio = aNum(f.precio)
  if (!Number.isFinite(precio) || precio < 0) return 0
  return Math.max(0, Math.round(precio) - descuentoDe(f) - bonoDe(f))
}

/** Reglas de validación por vehículo. Devuelve {} si todo está bien. */
const validar = (f) => {
  const err = {}
  const precio = aNum(f.precio)
  if (f.precio.trim() === '' || !Number.isFinite(precio)) err.precio = 'El precio es obligatorio.'
  else if (precio < 0) err.precio = 'El precio no puede ser negativo.'

  if (f.tieneBono) {
    const b = aNum(f.bono)
    if (f.bono.trim() === '' || !Number.isFinite(b)) err.bono = 'Ingresa el valor del bono.'
    else if (b <= 0) err.bono = 'El bono debe ser mayor que 0.'
  }
  if (f.tieneDescuento) {
    const p = aNum(f.descuentoPct)
    if (f.descuentoPct.trim() === '' || !Number.isFinite(p)) err.descuentoPct = 'Ingresa el porcentaje.'
    else if (p <= 0 || p > 100) err.descuentoPct = 'Debe estar entre 1 y 100.'
  }
  return err
}

/* ---------- tarjeta editable de cada vehículo ---------- */

function MotoAdminCard({ moto, form, err, guardado, ocupado, onCampo, onGuardar, onRestablecer }) {
  const cat = getCategoria(moto.categoria)
  const dto = descuentoDe(form)
  const bono = bonoDe(form)
  const final = precioFinalDe(form)
  const base = aNum(form.precio)

  return (
    <article className="amoto">
      <header className="amoto__head">
        <img src={img(moto)} alt="" loading="lazy" />
        <div className="amoto__id">
          <span className="tag">{cat?.nombre}</span>
          <h3>{moto.nombre}</h3>
          <small>{moto.resumen.cc} cc · {moto.resumen.hp} hp</small>
        </div>
      </header>

      <div className="amoto__fields">
        <label className="field">
          <span>Precio base (COP)</span>
          <input
            type="number" min="0" step="10000" inputMode="numeric"
            value={form.precio}
            onChange={(e) => onCampo('precio', e.target.value)}
            aria-invalid={!!err?.precio}
          />
          {Number.isFinite(base) && base >= 0 && form.precio.trim() !== '' && (
            <small className="field__hint">{cop(Math.round(base))}</small>
          )}
          {err?.precio && <small className="field__err" role="alert">{err.precio}</small>}
        </label>

        <label className="field">
          <span>Descripción (lema)</span>
          <input
            type="text" maxLength="90"
            value={form.lema}
            onChange={(e) => onCampo('lema', e.target.value)}
          />
        </label>

        <div className="amoto__row">
          <label className={`chk ${form.tieneBono ? 'is-on' : ''}`}>
            <input
              type="checkbox"
              checked={form.tieneBono}
              onChange={(e) => onCampo('tieneBono', e.target.checked)}
            />
            Tiene bono
          </label>
          <label className="field amoto__num">
            <span>Valor del bono (COP)</span>
            <input
              type="number" min="0" step="10000" inputMode="numeric"
              value={form.bono}
              disabled={!form.tieneBono}
              onChange={(e) => onCampo('bono', e.target.value)}
              aria-invalid={!!err?.bono}
            />
            {err?.bono && <small className="field__err" role="alert">{err.bono}</small>}
          </label>
        </div>

        <div className="amoto__row">
          <label className={`chk ${form.tieneDescuento ? 'is-on' : ''}`}>
            <input
              type="checkbox"
              checked={form.tieneDescuento}
              onChange={(e) => onCampo('tieneDescuento', e.target.checked)}
            />
            Tiene descuento
          </label>
          <label className="field amoto__num">
            <span>Descuento (%)</span>
            <input
              type="number" min="0" max="100" inputMode="numeric"
              value={form.descuentoPct}
              disabled={!form.tieneDescuento}
              onChange={(e) => onCampo('descuentoPct', e.target.value)}
              aria-invalid={!!err?.descuentoPct}
            />
            {err?.descuentoPct && <small className="field__err" role="alert">{err.descuentoPct}</small>}
          </label>
        </div>
      </div>

      <div className="amoto__tot">
        {dto > 0 && <small>Descuento {form.tieneDescuento ? `${aNum(form.descuentoPct)}%` : ''}: − {cop(dto)}</small>}
        {bono > 0 && <small>Bono: − {cop(bono)}</small>}
        <div>
          <span>Precio final</span>
          <strong>{cop(final)}</strong>
        </div>
      </div>

      <div className="amoto__actions">
        <button type="button" className="btn btn--dark btn--sm" onClick={onGuardar} disabled={ocupado}>
          {ocupado ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="amoto__reset" onClick={onRestablecer}>Restablecer</button>
        {guardado && (
          <span className="amoto__ok" role="status"><IconCheck width={16} height={16} /> Guardado</span>
        )}
      </div>
    </article>
  )
}

/* ---------- página del panel ---------- */

export default function AdminPanel() {
  const navigate = useNavigate()
  const modo = modoTarifario() // 'servidor' | 'local' (fijado al arrancar la app)
  const [formularios, setFormularios] = useState(estadoInicial)
  const [errores, setErrores] = useState({})
  const [guardados, setGuardados] = useState({})
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState('')      // slug que está guardando
  const [importando, setImportando] = useState(false)
  const [filtroCat, setFiltroCat] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const pendientesLocales = Object.keys(leerLocal()).length

  // Migración automática (una vez): si el servidor aún no tiene tarifario
  // y este navegador guardó cambios en localStorage, se publican solos.
  // Si el servidor YA tiene datos, no se pisa nada: manda el servidor.
  const migrado = useRef(false)
  useEffect(() => {
    if (migrado.current || modo !== 'servidor') return
    migrado.current = true
    const servidorTieneDatos = Object.keys(cargarTarifario()).length > 0
    const locales = leerLocal()
    if (servidorTieneDatos || Object.keys(locales).length === 0) return
    ;(async () => {
      try {
        for (const [slug, o] of Object.entries(locales)) {
          await guardarOverride(slug, o)
        }
        limpiarDatosLocales()
        aplicarTarifarioEnCatalogo()
        setFormularios(estadoInicial())
        setAviso('Se publicaron automáticamente los cambios que tenías guardados en este navegador.')
      } catch (e) {
        if (e.codigo === 'sesion') expirarSesion()
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lista = useMemo(
    () =>
      MOTOS.filter(
        (m) =>
          (!filtroCat || m.categoria === filtroCat) &&
          (!busqueda || m.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()))
      ),
    [filtroCat, busqueda]
  )

  const setCampo = (slug, campo, valor) =>
    setFormularios((prev) => ({ ...prev, [slug]: { ...prev[slug], [campo]: valor } }))

  const marcarGuardado = (slug) => {
    setGuardados((prev) => ({ ...prev, [slug]: true }))
    setTimeout(() => setGuardados((prev) => ({ ...prev, [slug]: false })), 2600)
  }

  /** La API respondió 401: la sesión PHP murió. Vuelve al login con aviso. */
  const expirarSesion = () => {
    marcarSesionExpirada()
    navigate('/admin/login', {
      replace: true,
      state: { desde: '/admin/panel', aviso: 'La sesión expiró. Vuelve a ingresar.' },
    })
  }

  /** Valida y guarda el override de una sola moto (servidor o local). */
  const guardar = async (slug) => {
    const f = formularios[slug]
    const err = validar(f)
    setErrores((prev) => ({ ...prev, [slug]: err }))
    if (Object.keys(err).length > 0) return

    setOcupado(slug)
    try {
      await guardarOverride(slug, {
        precio: Math.round(aNum(f.precio)),
        bono: f.tieneBono ? Math.round(aNum(f.bono)) : 0,
        descuentoPct: f.tieneDescuento ? Math.min(100, Math.max(0, aNum(f.descuentoPct))) : 0,
        lema: f.lema.trim(),
      })
      aplicarTarifarioEnCatalogo() // el sitio público refleja el cambio de inmediato
      marcarGuardado(slug)
      setAviso(modo === 'servidor'
        ? 'Guardado en el servidor: ya lo ven todos los visitantes.'
        : 'Cambios aplicados. Ya se ven en el sitio público de este navegador.')
    } catch (e) {
      if (e.codigo === 'sesion') return expirarSesion()
      setAviso(e.message || 'No se pudo guardar.')
    } finally {
      setOcupado('')
    }
  }

  /** Quita el override de una moto y vuelve a los valores base. */
  const restablecer = async (slug) => {
    try {
      await borrarOverride(slug)
      aplicarTarifarioEnCatalogo()
      const base = BASE_TARIFARIO[slug]
      setFormularios((prev) => ({
        ...prev,
        [slug]: {
          precio: String(base.precio),
          lema: base.lema,
          tieneBono: base.bono > 0,
          bono: base.bono > 0 ? String(base.bono) : '',
          tieneDescuento: false,
          descuentoPct: '',
        },
      }))
      setErrores((prev) => ({ ...prev, [slug]: {} }))
    } catch (e) {
      if (e.codigo === 'sesion') return expirarSesion()
      setAviso(e.message || 'No se pudo restablecer.')
    }
  }

  /** Borra TODOS los overrides (con confirmación). */
  const restablecerTodo = async () => {
    if (!window.confirm('¿Restablecer todos los precios y bonos a los valores originales?')) return
    try {
      await borrarOverride()
      aplicarTarifarioEnCatalogo()
      setFormularios(estadoInicial())
      setErrores({})
      setAviso('Tarifario restablecido a los valores originales.')
    } catch (e) {
      if (e.codigo === 'sesion') return expirarSesion()
      setAviso(e.message || 'No se pudo restablecer.')
    }
  }

  /** Migra los cambios guardados en localStorage de ESTE navegador al servidor. */
  const importarLocales = async () => {
    setImportando(true)
    try {
      const locales = leerLocal()
      for (const [slug, o] of Object.entries(locales)) {
        await guardarOverride(slug, o)
      }
      aplicarTarifarioEnCatalogo()
      setFormularios(estadoInicial())
      setAviso('Cambios locales publicados en el servidor: ya los ven todos los visitantes.')
    } catch (e) {
      if (e.codigo === 'sesion') return expirarSesion()
      setAviso(e.message || 'No se pudieron publicar los cambios locales.')
    } finally {
      setImportando(false)
    }
  }

  const salir = async () => {
    await cerrarSesion()
    navigate('/', { replace: true })
  }

  return (
    <div className="admin">
      <header className="admin__bar">
        <div className="container admin__bar-in">
          <Logo />
          <span className="admin__badge">Panel</span>
          <div className="admin__bar-actions">
            <Link to="/" className="btn btn--ghost btn--sm">Ver sitio</Link>
            <button type="button" className="btn btn--red btn--sm" onClick={salir}>
              <IconLogout width={16} height={16} /> Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <div className="container admin__body">
        <div className="admin__head">
          <div>
            <span className="kicker kicker--red">Administración</span>
            <h1 className="display display--lg">Precio de motos</h1>
            <p className="admin__lead">
              Edita precio, bono y descuento de cada modelo ({MOTOS.length} vehículos).
              Los cambios se reflejan al instante en el sitio público.
            </p>
            <span className={`admin__modo ${modo === 'servidor' ? 'is-server' : ''}`}>
              {modo === 'servidor'
                ? 'Guardando en el servidor · visible para todos'
                : 'Guardando en este navegador · sin backend detectado'}
            </span>
          </div>
          <button type="button" className="btn btn--outline" onClick={restablecerTodo}>
            Restablecer todo
          </button>
        </div>

        {modo === 'servidor' && pendientesLocales > 0 && (
          <p className="admin__aviso admin__aviso--info" role="status">
            Tienes {pendientesLocales} cambio(s) guardados solo en este navegador.
            <button type="button" className="admin__import" onClick={importarLocales} disabled={importando}>
              {importando ? 'Publicando…' : 'Publicarlos en el servidor'}
            </button>
          </p>
        )}

        <div className="toolbar">
          <div className="chips" role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              className={`chip ${!filtroCat ? 'is-on' : ''}`}
              onClick={() => setFiltroCat('')}
            >
              Todas <small>{MOTOS.length}</small>
            </button>
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${filtroCat === c.id ? 'is-on' : ''}`}
                onClick={() => setFiltroCat(c.id)}
              >
                {c.nombre} <small>{MOTOS.filter((m) => m.categoria === c.id).length}</small>
              </button>
            ))}
          </div>
          <div className="toolbar__right">
            <label className="search">
              <IconSearch width={18} height={18} />
              <input
                type="search"
                placeholder="Buscar modelo…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar modelo"
              />
            </label>
          </div>
        </div>

        {aviso && <p className="admin__aviso" role="status">{aviso}</p>}

        {lista.length === 0 ? (
          <p className="empty">No hay vehículos que coincidan con el filtro.</p>
        ) : (
          <div className="admin__grid">
            {lista.map((m) => (
              <MotoAdminCard
                key={m.slug}
                moto={m}
                form={formularios[m.slug]}
                err={errores[m.slug]}
                guardado={!!guardados[m.slug]}
                ocupado={ocupado === m.slug}
                onCampo={(campo, valor) => setCampo(m.slug, campo, valor)}
                onGuardar={() => guardar(m.slug)}
                onRestablecer={() => restablecer(m.slug)}
              />
            ))}
          </div>
        )}

        <p className="fineprint">
          {modo === 'servidor'
            ? 'Los cambios se guardan en el servidor (sumoto-data, fuera de public_html) y los ven todos los visitantes. Sobreviven a los despliegues.'
            : 'Sin API detectada: los cambios se guardan en localStorage de este navegador y solo los ves tú. Para publicarlos a todos, despliega la API PHP: ver README → «Panel de administración».'}
        </p>
      </div>
    </div>
  )
}
