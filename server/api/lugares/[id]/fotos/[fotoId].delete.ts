import { borrarObjeto } from '../../../../utils/fotos-store'

export default defineEventHandler(async (event) => {
  exigirEdicion(event)
  const id = getRouterParam(event, 'id')
  const fotoId = getRouterParam(event, 'fotoId')
  if (!id || !fotoId) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la foto' })
  }
  const lugar = await findLugar(id, event)
  if (!lugar) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }
  if (lugar.fotos.length <= 1) {
    throw createError({ statusCode: 400, statusMessage: 'La cancha necesita al menos una foto' })
  }
  const foto = lugar.fotos.find((item) => item.id === fotoId)
  if (!foto) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa foto' })
  }
  if (foto.fichaKey) await borrarObjeto(foto.fichaKey)
  if (foto.tarjetaKey) await borrarObjeto(foto.tarjetaKey)
  lugar.fotos = lugar.fotos.filter((item) => item.id !== fotoId)
  await guardarLugar(lugar)
  return presentarLugar(lugar)
})
