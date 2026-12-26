import { randomUUID } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const datos = await leerFormularioLugar(await readMultipartFormData(event), { fotoObligatoria: true })
  if (await nombreYaUsado(datos.nombre, undefined, event)) {
    throw createError({ statusCode: 409, statusMessage: 'Ya hay una cancha con ese nombre.' })
  }
  await exigirTurnstile(event, datos.turnstile)
  const coords = await ubicacionParaGuardar(datos)
  const lugar = {
    id: randomUUID(),
    nombre: datos.nombre,
    direccion: datos.direccion,
    distrito: datos.distrito,
    dias: datos.dias,
    horaDesde: datos.horaDesde,
    horaHasta: datos.horaHasta,
    nivel: datos.nivel,
    superficie: datos.superficie,
    fotos: [],
    organiza: datos.organiza,
    tiktok: datos.tiktok,
    mapsUrl: datos.mapsUrl,
    lat: coords.lat,
    lng: coords.lng,
    reportes: [],
    revision: 'pendiente' as const,
    activa: false,
    uploadToken: randomUUID(),
    creadoEn: new Date().toISOString()
  }
  await guardarLugar(lugar)
  if (datos.foto) {
    await agregarFotoConvertida(event, lugar, datos.foto)
  }
  setResponseStatus(event, 201)
  return {
    id: lugar.id,
    revision: lugar.revision,
    uploadToken: lugar.uploadToken,
    mensaje: 'Tu cancha quedó en revisión.'
  }
})
