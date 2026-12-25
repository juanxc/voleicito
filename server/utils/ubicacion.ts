import { coordenadasValidas } from '../../shared/lugar'
import { geocodeDireccion } from './geocode'
import { resolverCoordenadasMaps } from './maps'

export async function ubicacionDesdeEnlaceODireccion(mapsUrl: string, direccion: string, distrito: string) {
  try {
    const delEnlace = mapsUrl ? await resolverCoordenadasMaps(mapsUrl) : null
    if (delEnlace) {
      return { lat: delEnlace.lat, lng: delEnlace.lng, origen: 'enlace' as const }
    }
  } catch {
    // Si el enlace no se puede leer, se usa la dirección.
  }

  if (direccion && distrito) {
    const deDireccion = await geocodeDireccion(direccion, distrito)
    if (deDireccion.lat != null && deDireccion.lng != null) {
      return { lat: deDireccion.lat, lng: deDireccion.lng, origen: 'direccion' as const }
    }
  }

  return { lat: null, lng: null, origen: null }
}

export async function ubicacionParaGuardar(datos: {
  mapsUrl: string
  direccion: string
  distrito: string
  lat: number | null
  lng: number | null
}) {
  if (datos.lat != null && datos.lng != null && coordenadasValidas(datos.lat, datos.lng)) {
    return { lat: datos.lat, lng: datos.lng }
  }
  const ubicacion = await ubicacionDesdeEnlaceODireccion(datos.mapsUrl, datos.direccion, datos.distrito)
  return { lat: ubicacion.lat, lng: ubicacion.lng }
}
