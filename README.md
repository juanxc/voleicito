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

Documentación de Nuxt: [https://nuxt.com](https://nuxt.com).
