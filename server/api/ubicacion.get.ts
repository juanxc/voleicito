import { esUrlGoogleMaps } from '../../shared/lugar'
import { ubicacionDesdeEnlaceODireccion } from '../utils/ubicacion'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const mapsUrl = String(query.mapsUrl || '').trim()
  const direccion = String(query.direccion || '').trim()
  const distrito = String(query.distrito || '').trim()

  if (mapsUrl && !esUrlGoogleMaps(mapsUrl)) {
    throw createError({ statusCode: 400, statusMessage: 'Agrega un enlace válido de Google Maps' })
  }

  return ubicacionDesdeEnlaceODireccion(mapsUrl, direccion, distrito)
})
