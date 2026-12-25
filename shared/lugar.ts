export const DIAS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo'
] as const

export const NIVELES = ['Barrio', 'Intermedio', 'Competitivo'] as const
export const SUPERFICIES = ['losa', 'playa', 'indoor'] as const

export type Dia = (typeof DIAS)[number]
export type Nivel = (typeof NIVELES)[number]
export type Superficie = (typeof SUPERFICIES)[number]

export type ReporteLugar = {
  id: string
  motivo: string
  detalle: string
  creadoEn: string
}

export type Lugar = {
  id: string
  nombre: string
  direccion: string
  distrito: string
  dias: Dia[]
  horaDesde: string
  horaHasta: string
  nivel: Nivel
  superficie: Superficie
  foto: string
  organiza: string
  tiktok: string
  mapsUrl: string
  lat: number | null
  lng: number | null
  reportes: ReporteLugar[]
}

export function horarioTexto(lugar: Pick<Lugar, 'dias' | 'horaDesde' | 'horaHasta'>) {
  return `${lugar.dias.join(', ')} · ${lugar.horaDesde} - ${lugar.horaHasta}`
}

export function normalizarTikTok(value: string) {
  const raw = value.trim()
  if (!raw) return ''
  const fromUrl = raw.match(/tiktok\.com\/@([^/?#]+)/i)
  const user = (fromUrl?.[1] || raw.replace(/^@/, '')).trim()
  if (!/^[A-Za-z0-9._]{2,24}$/.test(user)) return ''
  return user
}

export function enlaceTikTok(usuario: string) {
  const user = normalizarTikTok(usuario)
  return user ? `https://www.tiktok.com/@${user}` : ''
}

export function esUrlGoogleMaps(value: string) {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    const host = url.hostname.replace(/^www\./, '')
    return (
      host === 'google.com' ||
      host === 'maps.google.com' ||
      host === 'maps.app.goo.gl' ||
      host === 'goo.gl' ||
      host.endsWith('.google.com')
    ) && (host !== 'google.com' || url.pathname.startsWith('/maps'))
  } catch {
    return false
  }
}

export function mapsUrlDesdeCoordenadas(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}

export function enlaceComoLlegar(lugar: Pick<Lugar, 'mapsUrl' | 'direccion' | 'distrito' | 'lat' | 'lng'>) {
  if (lugar.mapsUrl && esUrlGoogleMaps(lugar.mapsUrl)) {
    return lugar.mapsUrl
  }
  if (lugar.lat != null && lugar.lng != null) {
    return mapsUrlDesdeCoordenadas(lugar.lat, lugar.lng)
  }
  const query = encodeURIComponent(`${lugar.direccion}, ${lugar.distrito}`)
  return `https://www.google.com/maps/search/?api=1&query=${query}`
}
