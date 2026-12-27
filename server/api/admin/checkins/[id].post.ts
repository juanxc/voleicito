export default defineEventHandler(async event => {
  exigirEdicion(event)
  const id = getRouterParam(event, 'id')
  const accion = (await readBody<{ accion?: string }>(event))?.accion
  if (!id || (accion !== 'aprobar' && accion !== 'rechazar' && accion !== 'finalizar')) {
    throw createError({ statusCode: 400, statusMessage: 'Acción no válida' })
  }
  await moderarCheckin(id, accion)
  return { ok: true }
})
