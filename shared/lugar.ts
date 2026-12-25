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
  lat: number | null
  lng: number | null
  reportes: ReporteLugar[]
}

export function horarioTexto(lugar: Pick<Lugar, 'dias' | 'horaDesde' | 'horaHasta'>) {
  return `${lugar.dias.join(', ')} · ${lugar.horaDesde} - ${lugar.horaHasta}`
}

export function enlaceComoLlegar(lugar: Pick<Lugar, 'direccion' | 'distrito' | 'lat' | 'lng'>) {
  if (lugar.lat != null && lugar.lng != null) {
    return `https://www.openstreetmap.org/?mlat=${lugar.lat}&mlon=${lugar.lng}#map=17/${lugar.lat}/${lugar.lng}`
  }
  const query = encodeURIComponent(`${lugar.direccion}, ${lugar.distrito}`)
  return `https://www.openstreetmap.org/search?query=${query}`
}
