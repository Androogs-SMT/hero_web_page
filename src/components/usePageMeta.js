import { useEffect } from 'react'
import { getMoto, getCategoria, cop, precioFinal } from '../data/motos.js'

/* SEO por ruta: actualiza <title>, descripción y robots al navegar. */
const SITE = 'HERO | SUMOTO S.A. - VALLE'
const RUTAS = {
  '/': ['HERO | SUMOTO S.A. - VALLE · Concesionario autorizado Hero', 'Concesionario autorizado Hero en el Valle del Cauca: Hunk 160R 4V, Eco T, Xpulse y más. Precios con bono, financiación, taller y repuestos originales.'],
  '/motos': ['Motos Hero: catálogo y precios | SUMOTO S.A.', 'Todas las motos Hero: Trabajo, Urbanas, Doble Propósito y Scooter. Compara, consulta precios con bono y cotiza por WhatsApp.'],
  '/comparar': ['Comparar motos Hero | SUMOTO S.A.', 'Compara motos Hero lado a lado: precio, potencia, torque y ficha técnica.'],
  '/financiacion': ['Financiación de motos Hero | SUMOTO S.A.', 'Simula tu cuota y solicita tu estudio de crédito para tu moto Hero.'],
  '/posventa': ['Taller, repuestos y garantía Hero | SUMOTO S.A.', 'Taller autorizado, repuestos originales y garantía de fábrica Hero en el Valle del Cauca.'],
  '/concesionario': ['Sedes Hero en el Valle del Cauca | SUMOTO S.A.', 'Direcciones, horarios y contactos de las sedes Hero de SUMOTO S.A.'],
  '/contacto': ['Contacto | HERO SUMOTO S.A.', 'Escríbenos por WhatsApp o déjanos tus datos y un asesor te contacta.'],
}

function setMeta(name, value) {
  let el = document.head.querySelector(`meta[name="${name}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el) }
  el.setAttribute('content', value)
}

export default function usePageMeta(pathname) {
  useEffect(() => {
    let [title, desc] = RUTAS[pathname] || []
    let robots = 'index,follow'
    if (pathname.startsWith('/moto/')) {
      const m = getMoto(pathname.split('/')[2])
      if (m) {
        title = `Hero ${m.nombre}: precio y ficha técnica | SUMOTO S.A.`
        desc = `${m.nombre}: ${m.lema}. Desde ${cop(precioFinal(m))}. Cotiza, financia y agenda tu visita en el Valle del Cauca.`
      }
    } else if (pathname.startsWith('/motos/')) {
      const c = getCategoria(pathname.split('/')[2])
      if (c) { title = `Motos Hero ${c.nombre} | SUMOTO S.A.`; desc = `${c.lema}. ${c.descripcion || ''}`.trim() }
    } else if (pathname.startsWith('/admin')) {
      title = `Administración | ${SITE}`; robots = 'noindex,nofollow'
    }
    if (!title) { title = `Página no encontrada | ${SITE}`; robots = 'noindex,follow' }
    document.title = title
    setMeta('description', desc || RUTAS['/'][1])
    setMeta('robots', robots)
  }, [pathname])
}
