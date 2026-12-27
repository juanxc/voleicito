export default defineEventHandler(async (event) => {
  exigirEdicion(event)
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la cancha' })
  }
  const body = await readBody<{ accion?: string }>(event)
  const accion = body?.accion || ''
  const lugar = await findLugar(id, event)
  if (!lugar) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }
  if (accion === 'aprobar') {
    lugar.revision = 'aprobada'
    lugar.activa = true
    lugar.uploadToken = null
  } else if (accion === 'inactivar') {
    lugar.activa = false
  } else if (accion === 'activar') {
    if (lugar.revision !== 'aprobada') {
      throw createError({ statusCode: 400, statusMessage: 'Primero aprueba la cancha' })
    }
    lugar.activa = true
  } else {
    throw createError({ statusCode: 400, statusMessage: 'Acción no válida' })
  }
  await guardarLugar(lugar)
  if (!lugar.activa) await quitarCheckin(id)
  return presentarLugar(lugar)
})
