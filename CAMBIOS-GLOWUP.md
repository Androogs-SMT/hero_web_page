# Glow-up del frontend — Hero · SUMOTO S.A. (diciembre 2026)

Este glow-up se queda en un nivel premium sobrio, por debajo del sitio Suzuki · SUMOTO, que sigue siendo el más vistoso.

**Lo que se conservó sin cambios:**

- **Identidad Hero:** rojo `#e4002b`, negro y blanco; Barlow Condensed en itálica e Inter; esquinas redondeadas y cortes inclinados.
- **Funcionamiento:**
  - Tarifario y panel `/admin`, con la API PHP.
  - Selector de sedes.
  - Rotación de asesores de WhatsApp.
  - Formularios, comparador y simulador.

Antes de los cambios se guardó un respaldo completo en `_respaldo-antes-glowup-2026-12-21.tar.gz`, en la raíz del proyecto (sin `node_modules` ni `dist`).

## Qué cambió en el inicio

| Antes | Después |
|---|---|
| Carrusel de 3 banners a pantalla completa, recortados con `cover` y con estilos escritos dentro del componente | **Hero de video** con los 3 comerciales: Nueva Hunk 160R 4V, Nueva Eco T y Conoce Hero |
| — | **Cifras animadas**: modelos, categorías, garantía y sedes |
| "Encuentra tu Hero" | Se conserva, con el número de modelos por categoría y sombras más suaves |
| — | **Aprovecha los bonos**: carril deslizable con los modelos que tienen bono o descuento, ordenados de mayor a menor ahorro. Toma los valores del tarifario del panel |
| Banners a pantalla completa | **Campañas**: los mismos 3 banners en un carrusel dentro del contenedor, sin recortes, convertidos a WebP (de 2,4–2,9 MB a 110–290 KB) y con versión de 960 px para celulares (`srcset`) |
| Bloque de beneficios | Se conserva, con un enlace "Ver más" en cada tarjeta |
| — | **Visítanos en {sede}**: dirección, horarios, WhatsApp, "Cómo llegar" y "Cambiar sede", según la sede elegida |

### Hero de video

- Cada slide reproduce su clip sin sonido y, al terminar, pasa al siguiente. Las barras de las pestañas muestran el avance real del video.
- **"Ver con sonido"** abre el comercial completo en una ventana; se cierra con Esc o con clic afuera.
- El título, el precio "desde" y el bono salen del catálogo, así que reflejan lo que se cambie en el panel `/admin`.
- Los botones son "Conoce la moto" y "Cotizar", que usa el WhatsApp de la sede y respeta la rotación de asesores.
- El video se pausa solo cuando sale de la pantalla.
- En celulares se carga una versión liviana de 360p.
- Si el visitante tiene activado "reducir movimiento" o "ahorro de datos", se muestran imágenes fijas que rotan cada 8 s.

**Archivos de video en `public/videos/`:**

| Archivo | Contenido |
|---|---|
| `hunk-4v.mp4`, `eco-t.mp4`, `conoce-hero.mp4` | Clips de fondo en 720p, sin audio (1,7–3,3 MB) |
| `*-movil.mp4` | Clips para celular (0,4–1,5 MB) |
| `*-poster.webp` | Imagen que se ve mientras carga el video |
| `*-completo.mp4` | Comerciales completos con audio, para "Ver con sonido" |

El clip de "Conoce Hero" usa el tramo 1:32–1:58 del video "Conoce sobre nosotros" (escenas de ruta y pista).

## Cambios en todo el sitio

- **SEO:** cada ruta tiene su propio título, descripción y `robots`, incluidas las fichas de moto y las categorías (`usePageMeta.js`). `/admin` queda como `noindex`.
- **Accesibilidad:**
  - Enlace "Saltar al contenido".
  - Esc cierra el mega menú y el menú móvil.
  - El menú móvil queda `inert` cuando está cerrado.
  - Las pestañas de video tienen `role="tablist"`.
  - La ventana de video recibe el foco y lo devuelve al cerrar.
- **Menú móvil:** el botón para desplegar las categorías de "Motos" no se podía abrir (`megaMobile` nunca cambiaba). Ahora tiene un botón con flecha que lo despliega.
- **CSS:** se eliminaron los estilos del hero anterior, que ya no se usaban, y se agregaron espaciados fluidos con `clamp()`.

## Decisiones a validar

1. **Textos del slide "Conoce Hero":** son genéricos, para no afirmar cifras de la marca. Edítalos en `SLIDES` dentro de `src/components/VideoHero.jsx`.
2. **Comercial completo de "Conoce Hero":** pesa 15 MB, pero solo se descarga si el usuario pulsa "Ver con sonido".
3. **Banners originales:** los PNG/JPG siguen en `public/brand/` por si se usan en otro lugar.

## Archivos

- **Nuevos:**
  - `src/components/VideoHero.jsx`
  - `src/components/VideoModal.jsx`
  - `src/components/usePageMeta.js`
  - `public/videos/*` (12 archivos)
  - `public/brand/banner-*.webp` (6 archivos)
  - `CAMBIOS-GLOWUP.md`
- **Modificados:**
  - `src/pages/Inicio.jsx`
  - `src/App.jsx`
  - `src/components/Navbar.jsx`
  - `src/styles/global.css`
