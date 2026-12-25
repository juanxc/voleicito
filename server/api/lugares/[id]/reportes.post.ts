import { randomUUID } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el lugar' })
  }

  const body = await readBody<{ motivo?: string; detalle?: string }>(event)
  const motivo = body?.motivo?.trim() || ''
  const detalle = body?.detalle?.trim() || ''
  if (!motivo) {
    throw createError({ statusCode: 400, statusMessage: 'Indica el motivo del reporte' })
  }

  const lugares = await readLugares()
  const lugar = lugares.find((item) => item.id === id)
  if (!lugar) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos ese lugar' })
  }

  const reporte = {
    id: randomUUID(),
    motivo,
    detalle,
    creadoEn: new Date().toISOString()
  }
  lugar.reportes.push(reporte)
  await writeLugares(lugares)
  try {
    await enviarCorreoReporte(lugar, reporte)
  } catch (error) {
    console.error('No se pudo enviar el correo del reporte', error)
  }
  setResponseStatus(event, 201)
  return reporte
})
