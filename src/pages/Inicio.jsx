import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIAS, MOTOS, getMoto, img, cop, precioFinal, motosDe } from '../data/motos.js'
import { SITIO, SEDES, waLink, waClickHandler } from '../data/sitio.js'
import { IconArrow, IconShield, IconCard, IconWrench, IconBox, IconWhatsApp, IconChevron, IconPin, IconClock } from '../components/Icons.jsx'
import useReveal from '../components/useReveal.js'
import { useSede } from '../components/SedeProvider.jsx'
import VideoHero from '../components/VideoHero.jsx'
import MotoCard from '../components/MotoCard.jsx'

/* Banners de campañas (WebP optimizados; los originales PNG/JPG siguen en /public/brand). */
const BANNERS = [
  { src: '/brand/banner-1-millon', alt: 'Hero: eres uno en un millón' },
  { src: '/brand/banner-xpulse-pro', alt: 'Nueva Xpulse 200 Pro 2.0' },
  { src: '/brand/banner-michelin', alt: 'Motos Hero con llantas Michelin' },
]
const MS_BANNER = 5000

/* Cifra animada al entrar en pantalla. */
function Cifra({ valor, sufijo = '' }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(valor); return }
    let raf
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1200)
        setV(Math.round(valor * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.5 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [valor])
  return <b ref={ref}>{v}{sufijo}</b>
}

export default function Inicio() {
  const { sede, abrirSelector } = useSede()
  useReveal()

  // Modelos con bono o descuento, de mayor a menor ahorro.
  const bonos = MOTOS
    .filter((m) => (m.bono || 0) + (m.descuento || 0) > 0)
    .sort((a, b) => ((b.bono || 0) + (b.descuento || 0)) - ((a.bono || 0) + (a.descuento || 0)))
  const railRef = useRef(null)
  const mover = (d) => railRef.current?.scrollBy({ left: d * railRef.current.clientWidth * 0.8, behavior: 'smooth' })

  const msgVisita = `Hola, quiero agendar una visita a ${sede.nombre}.`

  return (
    <>
      <VideoHero />

      {/* Cifras rápidas */}
      <section className="stats" aria-label="Hero en cifras">
        <div className="container stats__grid">
          <div><Cifra valor={MOTOS.length} /><span>Modelos en catálogo</span></div>
          <div><Cifra valor={CATEGORIAS.length} /><span>Categorías</span></div>
          <div><b className="stats__txt">{SITIO.garantia}</b><span>Garantía de fábrica</span></div>
          <div><Cifra valor={Object.keys(SEDES).length} /><span>Sedes en el Valle</span></div>
        </div>
      </section>

      {/* Categorías */}
      <section className="section">
        <div className="container">
          <div className="section__head reveal">
            <div>
              <span className="kicker kicker--red">Portafolio Hero</span>
              <h2 className="display display--lg">Encuentra tu Hero</h2>
            </div>
            <Link to="/motos" className="link-arrow">Ver las {MOTOS.length} motos <IconArrow width={18} /></Link>
          </div>
          <div className="cats">
            {CATEGORIAS.map((c, k) => {
              const m = getMoto(c.destacada)
              const desde = Math.min(...motosDe(c.id).map(precioFinal))
              return (
                <Link key={c.id} to={`/motos/${c.id}`} className="cat reveal" style={{ '--d': `${k * 80}ms` }}>
                  <span className="cat__num">0{k + 1}</span>
                  <h3>{c.nombre}</h3>
                  <p>{c.lema}</p>
                  <img src={img(m)} alt="" loading="lazy" decoding="async" />
                  <span className="cat__foot">
                    <span>{motosDe(c.id).length} modelos · desde <b>{cop(desde)}*</b></span>
                    <span className="cat__go"><IconArrow /></span>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Bonos del mes */}
      {bonos.length > 0 && (
        <section className="section section--gray bonos">
          <div className="container">
            <div className="section__head reveal">
              <div>
                <span className="kicker kicker--red">Precios con bono</span>
                <h2 className="display display--lg">Aprovecha los bonos</h2>
              </div>
              <div className="rail-nav">
                <button type="button" onClick={() => mover(-1)} aria-label="Ver anteriores"><IconChevron width={18} height={18} style={{ transform: 'rotate(90deg)' }} /></button>
                <button type="button" onClick={() => mover(1)} aria-label="Ver siguientes"><IconChevron width={18} height={18} style={{ transform: 'rotate(-90deg)' }} /></button>
              </div>
            </div>
            <div className="rail" ref={railRef}>
              {bonos.map((m) => <div key={m.slug} className="rail__item"><MotoCard moto={m} /></div>)}
            </div>
            <p className="fineprint">* Precio de venta al público con bono vigente publicado por Hero Colombia. No incluye matrícula, SOAT ni seguros. Sujeto a cambios.</p>
          </div>
        </section>
      )}

      {/* Campañas */}
      <Campanas />

      {/* Beneficios */}
      <section className="perks">
        <div className="container perks__grid">
          <div className="perks__intro reveal">
            <span className="kicker">¿Por qué {sede.nombre}?</span>
            <h2 className="display">Tu moto, tu taller y tus repuestos en un solo lugar</h2>
            <a className="btn btn--red" href={waLink(msgVisita)} onClick={waClickHandler(msgVisita)} target="_blank" rel="noreferrer">
              <IconWhatsApp /> Agenda tu visita
            </a>
          </div>
          {[
            { i: <IconShield />, t: `Garantía ${SITIO.garantia}`, d: 'La garantía de fábrica de Hero Colombia, respaldada por nuestro taller.', to: '/posventa#garantia' },
            { i: <IconCard />, t: 'Financiación a tu medida', d: 'Te acompañamos en el estudio de crédito para que estrenes pronto.', to: '/financiacion' },
            { i: <IconWrench />, t: 'Taller autorizado', d: 'Técnicos capacitados y mantenimiento según el plan oficial Hero.', to: '/posventa' },
            { i: <IconBox />, t: 'Repuestos originales', d: 'Repuestos y accesorios genuinos para cuidar tu inversión.', to: '/posventa#repuestos' },
          ].map((p, k) => (
            <Link key={p.t} to={p.to} className="perk reveal" style={{ '--d': `${k * 80}ms` }}>
              <span className="perk__icon">{p.i}</span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
              <span className="perk__more">Ver más <IconArrow width={14} height={14} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Visítanos (según la sede elegida) */}
      <section className="section visit">
        <div className="container visit__box reveal">
          <div>
            <span className="kicker kicker--red">Te esperamos</span>
            <h2 className="display">Visítanos en {sede.nombre}</h2>
            <ul className="visit__list">
              <li><IconPin width={18} height={18} /> {sede.direccion}</li>
              <li><IconClock width={18} height={18} /> {SITIO.horarios.filter((h) => h.horas !== 'Cerrado').map((h) => `${h.dias}: ${h.horas}`).join(' · ')}</li>
            </ul>
          </div>
          <div className="visit__acts">
            <a className="btn btn--red" href={waLink(msgVisita)} onClick={waClickHandler(msgVisita)} target="_blank" rel="noreferrer"><IconWhatsApp /> Escríbenos</a>
            <a className="btn btn--outline" href={sede.mapaUrl} target="_blank" rel="noreferrer"><IconPin width={18} height={18} /> Cómo llegar</a>
            <button type="button" className="visit__change" onClick={abrirSelector}>Cambiar sede</button>
          </div>
        </div>
      </section>
    </>
  )
}

function Campanas() {
  const [b, setB] = useState(0)
  const [pausa, setPausa] = useState(false)
  useEffect(() => {
    if (pausa) return
    const t = setTimeout(() => setB((v) => (v + 1) % BANNERS.length), MS_BANNER)
    return () => clearTimeout(t)
  }, [b, pausa])
  return (
    <section className="section campanas" aria-label="Campañas Hero">
      <div className="container">
        <div
          className="promo reveal"
          onMouseEnter={() => setPausa(true)}
          onMouseLeave={() => setPausa(false)}
          onFocus={() => setPausa(true)}
          onBlur={() => setPausa(false)}
        >
          {BANNERS.map((x, k) => (
            <img
              key={x.src}
              className={`promo__img ${k === b ? 'is-on' : ''}`}
              src={`${x.src}.webp`}
              srcSet={`${x.src}-960.webp 960w, ${x.src}.webp 1920w`}
              sizes="(max-width: 1280px) 100vw, 1240px"
              alt={x.alt}
              loading="lazy"
              decoding="async"
              aria-hidden={k !== b}
            />
          ))}
          <button type="button" className="promo__arrow promo__arrow--prev" onClick={() => setB((b - 1 + BANNERS.length) % BANNERS.length)} aria-label="Campaña anterior">‹</button>
          <button type="button" className="promo__arrow promo__arrow--next" onClick={() => setB((b + 1) % BANNERS.length)} aria-label="Campaña siguiente">›</button>
          <div className="promo__dots">
            {BANNERS.map((x, k) => (
              <button key={x.src} type="button" className={k === b ? 'is-on' : ''} onClick={() => setB(k)} aria-label={`Ver campaña ${k + 1}`} aria-pressed={k === b} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
