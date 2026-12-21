import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import WhatsAppFab from './components/WhatsAppFab.jsx'
import Inicio from './pages/Inicio.jsx'
import Motos from './pages/Motos.jsx'
import MotoDetalle from './pages/MotoDetalle.jsx'
import Comparar from './pages/Comparar.jsx'
import Financiacion from './pages/Financiacion.jsx'
import Posventa from './pages/Posventa.jsx'
import Concesionario from './pages/Concesionario.jsx'
import Contacto from './pages/Contacto.jsx'
import NoEncontrado from './pages/NoEncontrado.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import AdminPanel from './pages/AdminPanel.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import { SedeProvider } from './components/SedeProvider.jsx'
import usePageMeta from './components/usePageMeta.js'

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  usePageMeta(pathname)

  // Las rutas de administración se muestran sin el marco del sitio público.
  const esAdmin = pathname.startsWith('/admin')

  return (
    <SedeProvider>
      {!esAdmin && <a href="#contenido" className="skip">Saltar al contenido</a>}
      {!esAdmin && <Navbar />}
      <main key={pathname} id="contenido" className="page-enter" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/motos" element={<Motos />} />
          <Route path="/motos/:categoria" element={<Motos />} />
          <Route path="/moto/:slug" element={<MotoDetalle />} />
          <Route path="/comparar" element={<Comparar />} />
          <Route path="/financiacion" element={<Financiacion />} />
          <Route path="/posventa" element={<Posventa />} />
          <Route path="/concesionario" element={<Concesionario />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/admin" element={<Navigate to="/admin/panel" replace />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/panel" element={<RequireAuth><AdminPanel /></RequireAuth>} />
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>
      {!esAdmin && <Footer />}
      {!esAdmin && <WhatsAppFab />}
    </SedeProvider>
  )
}
