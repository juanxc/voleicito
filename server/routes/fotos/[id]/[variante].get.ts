import { lugarPublico } from '../../../../shared/lugar'
import { leerObjeto } from '../../../utils/fotos-store'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const variante = getRouterParam(event, 'variante')
  if (!id || (variante !== 'ficha' && variante !== 'tarjeta')) {
    throw createError({ statusCode: 400, statusMessage: 'Foto no válida' })
  }

  const encontrada = await findFoto(id, event)
  if (!encontrada) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa foto' })
  }

  const publica = lugarPublico(encontrada.lugar)
  if (!publica && !edicionActiva(event)) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa foto' })
  }

  if (encontrada.foto.legado) {
    return sendRedirect(event, encontrada.foto.legado, 302)
  }

  const cacheApi = (globalThis as { caches?: { default?: Cache } }).caches
  const cache = publica ? cacheApi?.default : undefined
  const pedido = new Request(getRequestURL(event).toString(), { method: 'GET' })
  if (cache) {
    const guardada = await cache.match(pedido)
    if (guardada) return guardada
  }

  const clave = variante === 'ficha' ? encontrada.foto.fichaKey : encontrada.foto.tarjetaKey
  const objeto = await leerObjeto(clave)
  if (!objeto) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa foto' })
  }

  const respuesta = new Response(objeto.datos, {
    headers: {
      'Content-Type': objeto.tipo || 'image/webp',
      'Cache-Control': publica ? 'public, max-age=86400' : 'private, no-store'
    }
  })

  if (cache && publica) {
    const copia = respuesta.clone()
    const espera = event.context.cloudflare?.context?.waitUntil?.bind(event.context.cloudflare.context)
    if (espera) espera(cache.put(pedido, copia))
    else await cache.put(pedido, copia)
  }

  return respuesta
})
