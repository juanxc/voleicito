import { coordenadasDeMapsUrl, esUrlGoogleMaps } from '../../shared/lugar'

function hostPermitido(url: URL) {
  const host = url.hostname.replace(/^www\./, '')
  return (
    host === 'google.com' ||
    host === 'maps.google.com' ||
    host === 'maps.app.goo.gl' ||
    host === 'goo.gl' ||
    host.endsWith('.google.com')
  )
}

export async function resolverCoordenadasMaps(mapsUrl: string) {
  const directa = coordenadasDeMapsUrl(mapsUrl)
  if (directa) return directa
  if (!esUrlGoogleMaps(mapsUrl)) return null

  let actual = mapsUrl
  for (let intento = 0; intento < 6; intento++) {
    const coords = coordenadasDeMapsUrl(actual)
    if (coords) return coords

    let url: URL
    try {
      url = new URL(actual)
    } catch {
      return null
    }
    if (!hostPermitido(url)) return null

    const respuesta = await fetch(actual, {
      redirect: 'manual',
      headers: {
        Accept: 'text/html',
        'User-Agent': 'voleicito/1.0 (local venue finder)'
      }
    })
    const destino = respuesta.headers.get('location')
    if (destino && respuesta.status >= 300 && respuesta.status < 400) {
      actual = new URL(destino, actual).toString()
      continue
    }

    const finalUrl = respuesta.url || actual
    const desdeFinal = coordenadasDeMapsUrl(finalUrl)
    if (desdeFinal) return desdeFinal

    const cuerpo = await respuesta.text()
    return coordenadasDeMapsUrl(cuerpo)
  }

  return coordenadasDeMapsUrl(actual)
}
