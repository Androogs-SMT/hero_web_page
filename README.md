# Hero Palmira · SUMOTO S.A.

Sitio web del concesionario Hero de Palmira (Valle del Cauca), en **React 18 + Vite + React Router**.
Cada opción del menú es una pestaña (ruta) independiente; no es una página larga.

## Cómo ejecutarlo

```bash
npm install
npm run dev      # desarrollo en http://localhost:5173
npm run build    # genera /dist listo para publicar
npm run preview  # revisa el build
```

Requiere Node.js 18 o superior.

## Pestañas (rutas)

| Ruta | Contenido |
|---|---|
| `/` | Inicio: slider por categoría, accesos a categorías y beneficios |
| `/motos` y `/motos/:categoria` | Catálogo con filtros (Trabajo, Urbanas, Doble Propósito, Scooter), buscador, orden y selección para comparar |
| `/moto/:slug` | Ficha de cada moto: selector de color, precio con bono, especificaciones por pestañas, prueba de manejo |
| `/comparar` | Comparador de hasta 3 motos (`/comparar?m=hunk-160r-4v,xpulse-200-4v`) |
| `/financiacion` | Pasos, calculadora de cuota inicial y solicitud de crédito |
| `/posventa` | Taller, repuestos y garantía + agenda de cita |
| `/concesionario` | Quiénes somos, dirección, horarios y mapa |
| `/contacto` | Canales de contacto, formulario y política de datos |

Los formularios arman un mensaje y lo abren en **WhatsApp** (no requieren servidor).
Para conectarlos a un CRM, edita la función `enviar()` en `src/components/LeadForm.jsx`.

## Dónde editar

| Qué | Archivo |
|---|---|
| Dirección, teléfono, WhatsApp, correo, horarios, redes | `src/data/sitio.js` |
| Motos, precios, bonos, colores y fichas técnicas | `src/data/motos.js` |
| Colores de marca, tipografías, estilos | `src/styles/global.css` (variables en `:root`) |
| Logo oficial | `public/brand/logo-hero.svg` + `USAR_LOGO_OFICIAL = true` en `src/components/Logo.jsx` |
| Imágenes de motos | `public/motos/<slug>/<color>.webp` |
| Aliados financieros | `ALIADOS` en `src/pages/Financiacion.jsx` |

## ⚠️ Pendiente por validar antes de publicar

1. **Datos del concesionario** marcados como `POR CONFIRMAR` en `sitio.js` (dirección, teléfono, WhatsApp, horarios, redes, correo).
2. **Precios y bonos**: tomados de heromotos.com.co (modelos 2027, consultado en septiembre de 2026). Confirmar con el área comercial. Casos puntuales:
   - *Xpulse 200 Pro 4V*: la marca publica un precio final de $12.690.000; el bono se ajustó a $800.000 para cuadrar con ese valor.
   - *Xpulse Rally*: la marca publica un precio final de $13.090.000; el bono se ajustó a $500.000 para cuadrar con ese valor.
   - *Hunk 160R*: el precio con bono aplica a la versión básica; validar la versión RS.
3. **Nombres de colores** asignados según el nombre de cada archivo del catálogo (ej.: Hunk 160R `DSC_2506` quedó como "Gris / Azul").
4. **Frenos de la Hunk 125R**: la ficha publicada es ambigua (IBS vs. ABS); se dejó "Combinados con tecnología IBS".
5. **Logo oficial Hero**: se usa un distintivo genérico; reemplazar por el logo oficial que entregue HMCL Colombia según su manual de marca.
6. **Política de tratamiento de datos**: el texto en Contacto es de referencia; reemplazar por la política vigente de SUMOTO S.A.

## Panel de administración (`/admin`)

El enlace **«Actualizaciones»** del footer abre `/admin/login` y, tras ingresar,
lleva a `/admin/panel`: un tarifario para editar **precio, bono y descuento**
de cada moto, con precio final calculado en vivo (precio − descuento − bono).

| Ruta | Contenido |
|---|---|
| `/admin/login` | Inicio de sesión (usuario + contraseña con mostrar/ocultar) |
| `/admin/panel` | Tarifario editable. Ruta protegida: sin sesión redirige al login |

### Backend PHP (`public/api/` → `dist/api/`)

El panel funciona en **modo dual**: si la API PHP responde, los cambios se
guardan en el servidor y los ven **todos los visitantes**; si no hay API
(dev local, hosting sin PHP), usa `localStorage` como antes. El badge del
panel indica el modo activo.

| Endpoint | Acceso | Qué hace |
|---|---|---|
| `GET  /api/tarifario.php` | público | Devuelve el mapa de overrides `{slug:{precio,bono,descuentoPct,descuento,lema}}` |
| `PUT  /api/tarifario.php` | sesión | Crea/actualiza el override de UNA moto (revalida tipos y rangos, recalcula `descuento` en el servidor) |
| `DELETE /api/tarifario.php` | sesión | `{slug}` quita una moto · `{}` restablece todo |
| `POST /api/login.php` | público | Login → cookie de sesión HttpOnly + SameSite=Lax. Bloqueo por IP tras 5 fallos (15 min) |
| `POST /api/logout.php` | público | Destruye la sesión |
| `GET  /api/session.php` | público | Estado de sesión al arrancar la app |

### Usuarios y contraseñas

Las credenciales del servidor **no se guardan en el repositorio**. La API lee
un mapa `{"usuario":"hash-bcrypt"}` desde la variable de entorno
`SUMOTO_ADMIN_USUARIOS` o, si no existe, desde `admin-usuarios.json` en el
directorio de datos (`<raíz de la cuenta>/sumoto-data/`, o `api/data/` como
fallback). Sin esa configuración el login falla cerrado.

Para generar un hash:

```bash
php -r "echo password_hash('TU-CLAVE', PASSWORD_DEFAULT), PHP_EOL;"
```

Ejemplo de `admin-usuarios.json` (también viene `public/api/admin-usuarios.example.json`):

```json
{
  "admin": "PEGA-AQUI-EL-HASH-BCRYPT"
}
```

En modo local (sin API) siguen aplicando las variables `VITE_ADMIN_USER` /
`VITE_ADMIN_PASSWORD` de `.env` como simulación de desarrollo. `.env.example`
las deja vacías a propósito: define valores únicos solo en tu copia local.

### Dónde se guardan los datos

Los JSON se escriben **fuera de `public_html`**, en
`<raíz de la cuenta>/sumoto-data/` (`tarifario.json` e `intentos-login.json`),
así que ningún despliegue los borra. Si `open_basedir` lo impide, caen a
`api/data/` dentro del docroot, protegida por `api/data/.htaccess`
(`Require all denied`). Al primer uso con el directorio externo se **migra
automáticamente** un `tarifario.json` heredado de `api/data/`.

El `.htaccess` de la SPA ya excluye archivos reales (`!-f`/`!-d`), así que
`/api/*` no es capturado por el rewrite a `index.html`.

### Despliegue en cPanel

1. Genera el hash bcrypt de cada usuario autorizado.
2. `npm run build` → sube **todo** el contenido de `dist/` a `public_html`
   (incluye `api/` con los PHP).
3. Junto a `public_html` —no dentro— crea `sumoto-data/admin-usuarios.json`
   con el mapa de usuarios y hashes. Si el hosting no permite escribir fuera
   de `public_html`, usa `public_html/api/data/admin-usuarios.json`.
4. Verifica: `https://tudominio/api/session.php` debe responder JSON
   `{"ok":true,"autenticado":false,…}`.
5. Entra a `/admin`, guarda un precio y compruébalo desde otro navegador
   o dispositivo (modo incógnito).
6. En cPanel confirma que apareció `sumoto-data/` junto a `public_html`.

> Los cambios que ya tenías en `localStorage` de tu navegador se **publican
> solos** la primera vez que entras al panel con la API activa (siempre que el
> servidor aún no tenga datos — si ya tiene, manda el servidor). El aviso
> «Publicarlos en el servidor» solo aparece en ese caso de conflicto.

### Prueba local de la API (sin cPanel)

Con PHP instalado, sirve `dist/` con el servidor embebido (los archivos
`/api/*` son reales, no hace falta rewrite). Antes del login crea
`sumoto-data/admin-usuarios.json` en la raíz del proyecto con el hash bcrypt
de tu clave de prueba:

```bash
npm run build
cd dist
php -S localhost:8000

# Estado de sesión
curl -i http://localhost:8000/api/session.php

# Login (guarda la cookie)
curl -i -c cookies.txt -H "Content-Type: application/json" \
  -d '{"usuario":"admin","clave":"TU-CLAVE"}' \
  http://localhost:8000/api/login.php

# Guardar un override (con la cookie)
curl -i -b cookies.txt -X PUT -H "Content-Type: application/json" \
  -d '{"slug":"eco-100","precio":4990000,"bono":600000,"descuentoPct":10,"lema":"Test"}' \
  http://localhost:8000/api/tarifario.php

# Leerlo "desde otro dispositivo" (sin cookie, sin localStorage)
curl http://localhost:8000/api/tarifario.php

# Sin sesión debe rechazar con 401
curl -i -X PUT -H "Content-Type: application/json" \
  -d '{"slug":"eco-100","precio":1}' \
  http://localhost:8000/api/tarifario.php
```

En Windows, `DOCUMENT_ROOT` con `php -S` apunta a `dist/`, así que los datos
se escribirán en `dist/../sumoto-data` (raíz del proyecto) o en
`dist/api/data/` si falla la prueba de escritura; `admin-usuarios.json` debe
quedar en el mismo directorio de datos que use la API.

## Publicación

Es una SPA, así que el servidor debe redirigir todas las rutas a `index.html`. Ya vienen incluidos:
`public/_redirects` (Netlify), `vercel.json` (Vercel) y `public/.htaccess` (Apache/cPanel).
