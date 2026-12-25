import { randomUUID } from 'node:crypto'
import type { Lugar } from '../../shared/lugar'

export default defineEventHandler(async (event) => {
  const datos = await leerFormularioLugar(await readMultipartFormData(event), { fotoObligatoria: true })
  const coords = await geocodeDireccion(datos.direccion, datos.distrito)
  const lugares = await readLugares()
  const lugar: Lugar = {
    id: randomUUID(),
    nombre: datos.nombre,
    direccion: datos.direccion,
    distrito: datos.distrito,
    dias: datos.dias,
    horaDesde: datos.horaDesde,
    horaHasta: datos.horaHasta,
    nivel: datos.nivel,
    superficie: datos.superficie,
    foto: datos.fotoNueva || '',
    organiza: datos.organiza,
    tiktok: datos.tiktok,
    mapsUrl: datos.mapsUrl,
    lat: coords.lat,
    lng: coords.lng,
    reportes: []
  }
  lugares.push(lugar)
  await writeLugares(lugares)
  setResponseStatus(event, 201)
  return lugar
})
