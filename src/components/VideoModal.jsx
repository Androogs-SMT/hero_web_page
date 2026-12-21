import { useEffect, useRef } from 'react'
import { IconClose } from './Icons.jsx'

/** Ventana para ver un comercial completo con sonido. Esc o clic fuera cierran. */
export default function VideoModal({ src, poster, titulo, onClose }) {
  const boxRef = useRef(null)

  useEffect(() => {
    const previo = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    boxRef.current?.querySelector('button')?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previo?.focus?.()
    }
  }, [onClose])

  return (
    <div className="vmodal" onClick={onClose}>
      <div className="vmodal__box" ref={boxRef} role="dialog" aria-modal="true" aria-label={titulo || 'Video'} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="vmodal__close" onClick={onClose} aria-label="Cerrar video"><IconClose /></button>
        <video src={src} poster={poster} controls autoPlay playsInline />
      </div>
    </div>
  )
}
