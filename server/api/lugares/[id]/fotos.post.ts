export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la cancha' })
  }
  const lugar = await findLugar(id, event)
  if (!lugar) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }

  const parts = await readMultipartFormData(event)
  const token = parts?.find((part) => part.name === 'uploadToken' && !part.filename)?.data.toString('utf8').trim() || ''
  const admin = edicionActiva(event)
  const registroPendiente = lugar.revision === 'pendiente' && lugar.uploadToken && token === lugar.uploadToken
  if (!admin && !registroPendiente) {
    throw createError({ statusCode: 401, statusMessage: 'No puedes agregar fotos a esta cancha' })
  }

  const foto = leerFoto(parts, true)
  if (!foto) {
    throw createError({ statusCode: 400, statusMessage: 'La foto es obligatoria' })
  }
  await agregarFotoConvertida(event, lugar, foto)
  setResponseStatus(event, 201)
  return presentarLugar(lugar)
})
