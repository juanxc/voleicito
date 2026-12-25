import { randomUUID } from 'node:crypto'
import { lugarPublico } from '../../../../shared/lugar'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la cancha' })
  }

  const body = await readBody<{ motivo?: string; detalle?: string }>(event)
  const motivo = body?.motivo?.trim() || ''
  const detalle = body?.detalle?.trim() || ''
  if (!motivo) {
    throw createError({ statusCode: 400, statusMessage: 'Indica el motivo del reporte' })
  }

  const lugar = await findLugar(id, event)
  if (!lugar || !lugarPublico(lugar)) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }

  const reporte = {
    id: randomUUID(),
    motivo,
    detalle,
    creadoEn: new Date().toISOString(),
    leido: false,
    atendido: false
  }
  await agregarReporte(lugar.id, reporte)
  setResponseStatus(event, 201)
  return reporte
})
