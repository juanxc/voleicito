export default defineEventHandler(async (event) => {
  exigirEdicion(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Falta la cancha' })
  }

  const actual = await findLugar(id, event)
  if (!actual) {
    throw createError({ statusCode: 404, statusMessage: 'No encontramos esa cancha' })
  }

  const partes = await readMultipartFormData(event)
  const datos = await leerFormularioLugar(partes, { fotoObligatoria: false })
  const ordenFotos = (partes?.find((parte) => parte.name === 'ordenFotos')?.data.toString('utf8') || '')
    .split(',')
    .map((fotoId) => fotoId.trim())
    .filter(Boolean)
  let fotos = actual.fotos
  if (ordenFotos.length) {
    const actuales = new Map(actual.fotos.map((foto) => [foto.id, foto]))
    if (ordenFotos.length !== actuales.size || new Set(ordenFotos).size !== actuales.size || ordenFotos.some((fotoId) => !actuales.has(fotoId))) {
      throw createError({ statusCode: 400, statusMessage: 'El orden de las fotos no coincide con las fotos de la cancha' })
    }
    fotos = ordenFotos.map((fotoId) => actuales.get(fotoId)!)
  }
  if (await nombreYaUsado(datos.nombre, actual.id, event)) {
    throw createError({ statusCode: 409, statusMessage: 'Ya hay una cancha con ese nombre.' })
  }
  const coords = await ubicacionParaGuardar(datos)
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
    lat: coords.lat,
    lng: coords.lng,
    fotos
  }
  await guardarLugar(lugar)
  return presentarLugar(lugar)
})
