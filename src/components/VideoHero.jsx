import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMoto, cop, precioFinal } from '../data/motos.js'
import { waLink, waClickHandler } from '../data/sitio.js'
import { useSede } from './SedeProvider.jsx'
import { IconArrow, IconWhatsApp } from './Icons.jsx'
import VideoModal from './VideoModal.jsx'

/* ─────────────────────────────────────────────────────────────
   HERO DE VIDEO (inicio) – 3 comerciales oficiales Hero.
   Cada slide reproduce su clip sin sonido; al terminar pasa al
   siguiente. "Ver con sonido" abre el comercial completo.

   Archivos en /public/videos (generados a partir de los videos
   entregados por el concesionario):
     <id>.mp4          clip de fondo 720p, sin audio
     <id>-movil.mp4    clip de fondo 360p para celulares
     <id>-poster.webp  imagen inicial (carga inmediata)
     <id>-completo.mp4 comercial completo con audio
   Para cambiar textos o enlaces edita SLIDES.
   ───────────────────────────────────────────────────────────── */
const SLIDES = [
  {
    id: 'hunk-4v',
    tab: 'Nueva Hunk 160R 4V',
    kicker: 'Nueva Hunk 160R 4V',
    titulo: 'Llegó la que esperabas',
    moto: 'hunk-160r-4v',
  },
  {
    id: 'eco-t',
    tab: 'Nueva Eco T',
    kicker: 'Nueva Eco T',
    titulo: 'Economía total',
    moto: 'eco-t',
  },
  {
    id: 'conoce-hero',
    tab: 'Conoce Hero',
    kicker: 'Hero MotoCorp',
    titulo: 'Conoce Hero',
    texto: 'Detrás de cada moto hay una historia. Conoce la marca que respalda tu Hero.',
    cta: { to: '/concesionario', label: 'Conoce el concesionario' },
  },
]

const pad = (n) => String(n).padStart(2, '0')
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const esMovil = () => window.matchMedia('(max-width: 760px)').matches
const ahorraDatos = () => Boolean(navigator.connection?.saveData)

export default function VideoHero() {
  const { sede } = useSede()
  const videoRef = useRef(null)
  const secRef = useRef(null)
  const [i, setI] = useState(0)
  const [prog, setProg] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [modal, setModal] = useState(null)
  const [conVideo] = useState(() => !reduceMotion() && !ahorraDatos())
  const [movil] = useState(esMovil)

  const s = SLIDES[i]
  const moto = s.moto ? getMoto(s.moto) : null
  const ir = (n) => { setI((n + SLIDES.length) % SLIDES.length); setProg(0) }

  // Al cambiar de slide: reiniciar y reproducir (si no está en pausa).
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.currentTime = 0
    if (!pausado) v.play().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  // Pausa automática fuera de pantalla o con el modal abierto.
  useEffect(() => {
    const v = videoRef.current
    const sec = secRef.current
    if (!v || !sec) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !pausado && !modal) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.2 })
    io.observe(sec)
    return () => io.disconnect()
  }, [pausado, modal])

  // Sin video (movimiento reducido / ahorro de datos): rotación lenta por tiempo.
  useEffect(() => {
    if (conVideo || pausado) return
    const t = setTimeout(() => ir(i + 1), 8000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, conVideo, pausado])

  const togglePausa = () => {
    const v = videoRef.current
    if (v) { if (pausado) v.play().catch(() => {}); else v.pause() }
    setPausado(!pausado)
  }

  const texto = s.texto || moto?.lema
  const msg = moto ? `Hola, quiero información de la ${moto.nombre} en ${sede.nombre}.` : `Hola, quiero información de las motos Hero en ${sede.nombre}.`

  return (
    <section className="vh" ref={secRef} aria-label="Lanzamientos Hero">
      <div className="vh__media" aria-hidden="true">
        {conVideo ? (
          <video
            key={s.id}
            ref={videoRef}
            className="vh__video"
            src={`/videos/${s.id}${movil ? '-movil' : ''}.mp4`}
            poster={`/videos/${s.id}-poster.webp`}
            muted
            playsInline
            autoPlay
            preload="auto"
            onTimeUpdate={(e) => setProg(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
            onEnded={() => ir(i + 1)}
          />
        ) : (
          <img key={s.id} className="vh__video" src={`/videos/${s.id}-poster.webp`} alt="" />
        )}
        <span className="vh__shade" />
      </div>

      <div className="container vh__inner">
        <div className="vh__copy" key={s.id}>
          <span className="kicker kicker--light">{s.kicker}</span>
          <h1 className="display display--xl vh__title">{s.titulo}</h1>
          {texto && <p className="vh__text">{texto}</p>}
          {moto && (
            <p className="vh__price">
              <small>Desde</small>
              <strong>{cop(precioFinal(moto))}*</strong>
              {moto.bono > 0 && <em>Bono {cop(moto.bono)}</em>}
            </p>
          )}
          <div className="vh__ctas">
            {moto ? (
              <Link className="btn btn--red" to={`/moto/${moto.slug}`}>Conoce la {moto.nombre} <IconArrow width={18} height={18} /></Link>
            ) : (
              <Link className="btn btn--red" to={s.cta.to}>{s.cta.label} <IconArrow width={18} height={18} /></Link>
            )}
            <a className="btn btn--ghost" href={waLink(msg)} onClick={waClickHandler(msg)} target="_blank" rel="noreferrer">
              <IconWhatsApp width={18} height={18} /> Cotizar
            </a>
            <button type="button" className="vh__play" onClick={() => setModal(s.id)}>
              <span className="vh__playIcon" aria-hidden="true">▶</span> Ver con sonido
            </button>
          </div>
        </div>
      </div>

      <div className="container vh__nav">
        <div className="vh__tabs" role="tablist" aria-label="Videos destacados">
          {SLIDES.map((x, n) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={n === i}
              className={`vh__tab ${n === i ? 'is-on' : ''}`}
              onClick={() => ir(n)}
            >
              <span className="vh__bar"><span style={{ transform: `scaleX(${n === i ? prog : n < i ? 1 : 0})` }} /></span>
              <b>{pad(n + 1)}</b> {x.tab}
            </button>
          ))}
        </div>
        <button type="button" className="vh__pause" onClick={togglePausa} aria-label={pausado ? 'Reproducir videos' : 'Pausar videos'} aria-pressed={pausado}>
          {pausado ? '▶' : '❚❚'}
        </button>
      </div>

      {modal && (
        <VideoModal
          src={`/videos/${modal}-completo.mp4`}
          poster={`/videos/${modal}-poster.webp`}
          titulo={SLIDES.find((x) => x.id === modal)?.titulo}
          onClose={() => setModal(null)}
        />
      )}
    </section>
  )
}
