async function buscar(query: string) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'voleicito/1.0 (local venue finder)'
    }
  })
  if (!response.ok) {
    return null
  }
  const results = (await response.json()) as Array<{ lat: string; lon: string }>
  const first = results[0]
  if (!first) {
    return null
  }
  return { lat: Number(first.lat), lng: Number(first.lon) }
}

export async function geocodeDireccion(direccion: string, distrito: string) {
  try {
    return (
      (await buscar(`${direccion}, ${distrito}, Lima, Peru`)) ||
      (await buscar(`${distrito}, Lima, Peru`)) || { lat: null, lng: null }
    )
  } catch {
    return { lat: null, lng: null }
  }
}
