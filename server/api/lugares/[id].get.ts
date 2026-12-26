import { lugarPublico } from '../../../shared/lugar'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la cancha' })
  }
  const lugar = await findLugar(id, event)
  if (!lugar || (!lugarPublico(lugar) && !edicionActiva(event))) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }
  return presentarLugar(lugar)
})
