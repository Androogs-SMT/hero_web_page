import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { iniciarTarifario } from './data/tarifario.js'
import { aplicarTarifarioEnCatalogo } from './data/motos.js'
import { verificarSesion } from './data/admin.js'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700-italic.css'
import '@fontsource/barlow-condensed/800-italic.css'
import './styles/global.css'

/**
 * Bootstrap: espera el tarifario (servidor o navegador) y el estado de
 * sesión ANTES del primer render, para que el sitio público pinte ya con
 * los precios vigentes. Si no hay API PHP, ambos caen en modo local.
 */
async function iniciarApp() {
  await Promise.all([iniciarTarifario(), verificarSesion()])
  aplicarTarifarioEnCatalogo() // re-aplica con lo que llegó del servidor
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  )
}

iniciarApp()
