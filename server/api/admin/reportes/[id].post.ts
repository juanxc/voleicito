import { actualizarReporte } from '../../../utils/lugares-store'

export default defineEventHandler(async (event) => {
  exigirEdicion(event)
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el reporte' })
  }

  const body = await readBody<{ leido?: boolean; atendido?: boolean }>(event)
  const cambios: { leido?: boolean; atendido?: boolean } = {}
  if (typeof body?.leido === 'boolean') cambios.leido = body.leido
  if (typeof body?.atendido === 'boolean') cambios.atendido = body.atendido
  if (cambios.leido === undefined && cambios.atendido === undefined) {
    throw createError({ statusCode: 400, statusMessage: 'Indica si el reporte está leído o atendido' })
  }

  const actualizado = await actualizarReporte(id, cambios, event)
  if (!actualizado) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos ese reporte' })
  }
  return actualizado
})
