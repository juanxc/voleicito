export default defineEventHandler(async (event) => {
  exigirEdicion(event)
  const lugares = await readLugares(event)
  return lugares.map((lugar) => presentarLugar(lugar))
})
