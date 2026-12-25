# voleicito

voleicito sirve para encontrar dónde jugar vóley. Muestra canchas y pichangas, permite filtrar por distrito, día, hora, nivel o superficie, y abre la ficha de cada lugar con el enlace para llegar.

La app está hecha con Nuxt 4 y Vue 3. El mapa usa OpenStreetMap y no necesita una clave.

## Cómo correrla con Node 24

Usa Node 24. En esta máquina:

```bash
source ~/.nvm/nvm.sh
nvm use 24
npm install
npm run dev
```

La app queda en [http://localhost:3000](http://localhost:3000).

También puedes generar la versión de producción:

```bash
npm run build
npm run preview
```

## Variables de entorno

Copia `.env.example` a `.env`. El archivo de ejemplo deja la contraseña vacía:

```bash
NUXT_ADMIN_PASSWORD=
```

En `.env` pon tu propia `NUXT_ADMIN_PASSWORD`. No subas `.env` al repositorio y no escribas la contraseña real en `.env.example`. Reinicia `npm run dev` después de guardar `.env`.

Si `NUXT_ADMIN_PASSWORD` está vacía, la edición de lugares permanece cerrada.

## Dónde se guardan los lugares

Los lugares se guardan en `.data/lugares.json`. El registro de un lugar nuevo está abierto para cualquiera. Los reportes también se guardan en ese archivo.

## Editar un lugar

Para editar un lugar hace falta la contraseña de administración. Abre la ficha, por ejemplo `/lugares/los-pinos`, pulsa **Editar lugar** e ingresa la `NUXT_ADMIN_PASSWORD` de tu `.env`. El servidor comprueba esa contraseña. Si no está configurada, nadie puede editar.
