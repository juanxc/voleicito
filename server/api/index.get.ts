import { lugarPublico } from '../../shared/lugar'

export default defineEventHandler(async (event) => {
  const lugares = await readLugares(event)
  return lugares.filter((lugar) => lugarPublico(lugar)).map((lugar) => presentarLugar(lugar))
})
