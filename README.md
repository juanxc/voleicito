# voleicito

voleicito sirve para encontrar dónde jugar vóley. Muestra canchas y pichangas, permite filtrar por distrito, día, hora, nivel o superficie con **Buscar** y **Limpiar**, ordenar la lista con **Cerca de mí** (sin eso, las canchas registradas más recientemente van primero), y abre la ficha de cada cancha con el enlace para llegar. Para cualquier consulta, el contacto es voleyfuego@gmail.com.

La app está hecha con Nuxt 4 y Vue 3. El mapa usa Leaflet y OpenStreetMap, sin clave.

## Cómo correrla con Node 24

Usa Node 24. En esta máquina:

```bash
source ~/.nvm/nvm.sh
nvm use 24
npm install
npm run dev
```

La app queda en [http://localhost:3000](http://localhost:3000).

Si faltan las claves de Neon, `npm run dev` usa un modo local. Lee `.data/lugares.json` sin borrarlo y guarda los cambios en `.data/lugares-app.json`. Las fotos convertidas quedan en `.data/fotos`. Esos archivos no entran al repositorio.

Cuando estén las claves de Neon, el mismo `npm run dev` crea las tablas si hacen falta. Si la base está vacía y existe `.data/lugares.json`, importa esas canchas como aprobadas y activas, y no borra el archivo original ni las fotos locales.

## Variables de entorno

Copia `.env.example` a `.env`. El archivo de ejemplo deja todos los valores vacíos.

```bash
NUXT_ADMIN_PASSWORD=
NUXT_DATABASE_URL=
NUXT_PHOTOS_ENDPOINT=
NUXT_PHOTOS_ACCESS_KEY_ID=
NUXT_PHOTOS_SECRET_ACCESS_KEY=
NUXT_PHOTOS_BUCKET=
NUXT_PHOTOS_REGION=
NUXT_PUBLIC_TURNSTILE_SITE_KEY=
NUXT_TURNSTILE_SECRET=
```

En `.env` pon tus propios valores. No subas `.env` al repositorio y no escribas secretos en `.env.example`. Reinicia `npm run dev` después de guardar `.env`.

`NUXT_DATABASE_URL` es la cadena de conexión del proyecto de la base. Las variables `NUXT_PHOTOS_*` son del segundo proyecto de Neon, el de las fotos. El bucket se crea privado desde el primer momento. La región por defecto, si la dejas vacía, es `us-east-2`.

Si `NUXT_ADMIN_PASSWORD` está vacía, nadie puede editar, aprobar ni inactivar.

## Registro, revisión y fotos

Cualquiera puede registrar una cancha. Si el enlace de Google Maps trae coordenadas, el pin se coloca ahí; si no, se usa la dirección. En el registro y en la edición se puede arrastrar el pin en el mapa de OpenStreetMap antes de guardar. **Cómo llegar** sigue abriendo Google Maps. Hacen falta de 1 a 3 fotos, en JPG, PNG, WebP, HEIC o HEIF, de hasta 7 MB cada una. Cada foto se envía en su propia petición. El servidor la pasa a WebP y la recorta al centro en horizontal 4:3, el tamaño normal de una foto de celular: 1600×1200 para la ficha y 1200×900 para la tarjeta. La ficha y las tarjetas muestran todas las fotos con esas mismas proporciones.

El registro usa Turnstile. El servidor valida el token antes de guardar. Sin las claves, en tu máquina el registro local puede probarse; en el sitio publicado el registro queda cerrado hasta configurar Turnstile.

Una cancha nueva queda pendiente. Quien la registra ve que quedó en revisión. La lista pública y el mapa solo muestran canchas aprobadas y activas.

## Editar, aprobar e inactivar

Hace falta `NUXT_ADMIN_PASSWORD`. El botón **Ingresar** de la cabecera abre la pantalla de acceso. Con la sesión abierta ves el panel: las canchas pendientes, aprobar, inactivar, reactivar y editar los datos y las fotos, siempre entre 1 y 3. Al editar, **Poner primera** y las flechas cambian el orden de las fotos, que se guarda con **Guardar cambios**. La primera foto es la de la tarjeta y la que abre la ficha. El mismo panel lista los reportes en dos pestañas: primero los no atendidos y después los atendidos. Cada reporte muestra una etiqueta de leído o no leído y se abre para ver el tipo y el detalle. Al abrirlo queda leído. Dentro de cada pestaña, los no leídos van primero. El botón Atendido lo pasa a la pestaña de atendidos. Los reportes se guardan en la base. No se envían por correo. La ficha pública no pide la contraseña y no muestra la revisión.

En el sitio publicado, con HTTPS, la cookie de edición va marcada como segura.

## Publicar en Cloudflare Workers

El frontend y la API se publican en Cloudflare Workers. El comando de construcción es:

```bash
npm run build
```

Ese comando usa el preset `cloudflare_module`. En el Worker activa el binding de Images. Las variables de Neon, Turnstile y la contraseña se cargan en Cloudflare como secretos (`npx wrangler secret put NOMBRE`), no en el repositorio.

Cada push a `master` construye y publica el Worker `voleicito` con la acción `.github/workflows/deploy.yml`. También se puede lanzar a mano desde la pestaña Actions. La acción no toca los secretos del Worker: `wrangler deploy` los conserva, y `keep_vars` en `wrangler.jsonc` conserva también las variables puestas en el panel de Cloudflare.

Para que funcione, crea una sola vez el secreto de GitHub:

1. En Cloudflare, ve a **My Profile → API Tokens → Create Token** y usa la plantilla **Edit Cloudflare Workers**, limitada a tu cuenta.
2. En GitHub, ve al repositorio, **Settings → Secrets and variables → Actions → New repository secret**, con el nombre `CLOUDFLARE_API_TOKEN` y el token como valor.

No conectes además el repositorio en Cloudflare (Workers Builds), o cada push publicaría dos veces.

Las fotos públicas se piden al propio sitio. El Worker las lee del bucket privado y las guarda con la Cache API. Una foto de cancha pendiente o inactiva no entra en esa caché pública.
