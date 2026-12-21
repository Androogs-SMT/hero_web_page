import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { IconEye, IconEyeOff } from '../components/Icons.jsx'
import { iniciarSesion, sesionActiva } from '../data/admin.js'

/**
 * LOGIN DEL PANEL DE ADMINISTRACIÓN (/admin/login)
 * Validación en cliente + estado de carga + mensajes de error claros.
 * La verificación real vive en data/admin.js (ver comentarios allí
 * para conectar un backend).
 */
export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const destino = location.state?.desde || '/admin/panel'

  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')

  // Si ya hay sesión, no tiene sentido mostrar el login.
  if (sesionActiva()) return <Navigate to={destino} replace />

  const enviar = async (event) => {
    event.preventDefault()
    // Validación en cliente: campos obligatorios.
    const err = {}
    if (!usuario.trim()) err.usuario = 'Ingresa el usuario.'
    if (!clave) err.clave = 'Ingresa la contraseña.'
    setErrores(err)
    setErrorGeneral('')
    if (Object.keys(err).length > 0) return

    setCargando(true)
    const res = await iniciarSesion(usuario, clave)
    setCargando(false)
    if (res.ok) navigate(destino, { replace: true })
    else setErrorGeneral(res.error)
  }

  return (
    <section className="auth">
      <div className="auth__card">
        <Logo />
        <span className="kicker kicker--red">Acceso restringido</span>
        <h1 className="display display--sm">Actualizaciones</h1>
        <p className="auth__lead">Panel de administración de precios y bonos de {`SUMOTO S.A.`}</p>

        {location.state?.aviso && (
          <p className="auth__alert" role="alert">{location.state.aviso}</p>
        )}

        <form className="auth__form" onSubmit={enviar} noValidate>
          <label className="field" htmlFor="admin-usuario">
            <span>Usuario</span>
            <input
              id="admin-usuario"
              type="text"
              autoComplete="username"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              aria-invalid={!!errores.usuario}
              aria-describedby={errores.usuario ? 'err-usuario' : undefined}
            />
            {errores.usuario && <small className="field__err" id="err-usuario" role="alert">{errores.usuario}</small>}
          </label>

          <label className="field" htmlFor="admin-clave">
            <span>Contraseña</span>
            <span className="field__pass">
              <input
                id="admin-clave"
                type={verClave ? 'text' : 'password'}
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                aria-invalid={!!errores.clave}
                aria-describedby={errores.clave ? 'err-clave' : undefined}
              />
              <button
                type="button"
                className="field__eye"
                onClick={() => setVerClave((v) => !v)}
                aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={verClave}
              >
                {verClave ? <IconEyeOff /> : <IconEye />}
              </button>
            </span>
            {errores.clave && <small className="field__err" id="err-clave" role="alert">{errores.clave}</small>}
          </label>

          {errorGeneral && <p className="auth__alert" role="alert">{errorGeneral}</p>}

          <button className="btn btn--red btn--block" type="submit" disabled={cargando}>
            {cargando ? 'Verificando…' : 'Ingresar'}
          </button>
        </form>

        <p className="auth__foot">
          Uso exclusivo del personal autorizado de SUMOTO S.A. · <Link to="/">Volver al sitio</Link>
        </p>
      </div>
    </section>
  )
}
