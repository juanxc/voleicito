# voleicito

> Encuentra donde jugar voley

## Requisitos

- Node.js 22.22.3+, 24.15.0+ o 26+

## Build Setup

```bash
# install dependencies
npm install

# serve with hot reload at localhost:3000
npm run dev

# build for production and launch server
npm run build
npm run preview

# generate static project
npm run generate
```

La lista, el alta y los reportes viven en la misma app Nuxt. `GET /api` devuelve los lugares. El registro guarda en `.data/lugares.json`. El mapa usa OpenStreetMap y no necesita una clave.

Cuando alguien envía un reporte, el servidor guarda el reporte y manda un correo a `voleyfuego@gmail.com`. Copia `.env.example` a `.env` y completa:

- `NUXT_SMTP_USER`: la cuenta de Gmail que envía el correo
- `NUXT_SMTP_PASS`: la contraseña de aplicación de esa cuenta de Gmail
- `NUXT_SMTP_FROM`: opcional; si queda vacío, se usa `NUXT_SMTP_USER`
- `NUXT_REPORT_EMAIL_TO`: destino del aviso; por defecto `voleyfuego@gmail.com`

Reinicia `npm run dev` después de guardar `.env`. Sin esas variables el reporte se guarda y el correo no se envía.

Documentación de Nuxt: [https://nuxt.com](https://nuxt.com).
