import { Link } from 'react-router-dom'
import { useSede } from './SedeProvider.jsx'

  // Logo del concesionario.
  //  Para usar el logo oficial Hero (suministrado por HMCL Colombia),
  // coloca el archivo en /public/brand/logo-hero.svg y cambia USAR_LOGO_OFICIAL a true.
  

export default function Logo({ onClick }) {
  const { sede } = useSede()
  return (
    <Link
      to="/"
      className="logo"
      onClick={onClick}
      aria-label={`${sede.nombre} – inicio`}
    >
      <img
        className="logo__image"
        src="/brand/hero_logo.png"
        alt="Hero"
      />
      <span className="logo__divider" aria-hidden="true" />
      <img
        className="logo__sumoto"
        src="/brand/sumoto_logo.png"
        alt="SUMOTO S.A."
      />
    </Link>
  )
}
