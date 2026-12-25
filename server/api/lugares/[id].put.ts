export default defineEventHandler(async (event) => {
  exigirEdicion(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta el lugar' })
  }

  const lugares = await readLugares()
  const index = lugares.findIndex((item) => item.id === id)
  if (index === -1) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos ese lugar' })
  }

  const actual = lugares[index]
  const datos = await leerFormularioLugar(await readMultipartFormData(event), { fotoObligatoria: false })
  const coords = await geocodeDireccion(datos.direccion, datos.distrito)
  const lugar = {
    ...actual,
    nombre: datos.nombre,
    direccion: datos.direccion,
    distrito: datos.distrito,
    dias: datos.dias,
    horaDesde: datos.horaDesde,
    horaHasta: datos.horaHasta,
    nivel: datos.nivel,
    superficie: datos.superficie,
    organiza: datos.organiza,
    tiktok: datos.tiktok,
    mapsUrl: datos.mapsUrl,
    foto: datos.fotoNueva || actual.foto,
    lat: coords.lat,
    lng: coords.lng
  }
  lugares[index] = lugar
  await writeLugares(lugares)
  return lugar
})
