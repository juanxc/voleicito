export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el lugar' })
  }
  const lugar = await findLugar(id)
  if (!lugar) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos ese lugar' })
  }
  return lugar
})
