import { leerObjeto } from '../../../utils/fotos-store'

export default defineEventHandler(async event => {
  const id = getRouterParam(event, 'id')
  const variante = getRouterParam(event, 'variante')
  const noDisponible = () => createError({ statusCode: 404, statusMessage: 'Foto no disponible' })
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!id || (variante !== 'mini' && variante !== 'grande')) throw noDisponible()
  const checkin = (await listarCheckins()).find(c => c.fotoId === id)
  if (!checkin || (checkin.estado !== 'activo' && !edicionActiva(event))) throw noDisponible()
  const objeto = await leerObjeto(claveCheckin(id, variante))
  if (!objeto) throw noDisponible()
  setResponseHeader(event, 'Content-Type', 'image/webp')
  return Buffer.from(objeto.datos)
})
