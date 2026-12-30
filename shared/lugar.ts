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

export const OPCIONES_SUPERFICIE = [
  { value: 'losa', label: 'Losa' },
  { value: 'playa', label: 'Playa' },
  { value: 'indoor', label: 'Indoor' }
]

export function formatearHora(hora: string) : string {
  const [horas, minutos] = hora.split(':')

  if(!horas || !minutos) return ''

  const hora24 = Number(horas)
  const periodo = hora24 >= 12 ? 'PM' : 'AM'
  const hora12 = hora24 % 12 || 12

  return `${hora12}:${minutos} ${periodo}`
}

export function opcionesHora(actual = '') {
  const horas: string[] = []
  for (let minutos = 0; minutos < 24 * 60; minutos += 30) {
    horas.push(`${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`)
  }
  if (/^\d{2}:\d{2}$/.test(actual) && !horas.includes(actual)) {
    horas.push(actual)
    horas.sort()
  }
  return horas.map((hora) => ({ value: hora, label: formatearHora(hora) }))
}

export type Dia = (typeof DIAS)[number]
export type Nivel = (typeof NIVELES)[number]
export type Superficie = (typeof SUPERFICIES)[number]
export type RevisionLugar = 'pendiente' | 'aprobada'

export type ReporteLugar = {
  id: string
  motivo: string
  detalle: string
  creadoEn: string
  leido: boolean
  atendido: boolean
}

export type FotoLugar = {
  id: string
  ficha: string
  tarjeta: string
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
  fotos: FotoLugar[]
  organiza: string
  tiktok: string
  mapsUrl: string
  lat: number | null
  lng: number | null
  reportes: ReporteLugar[]
  revision: RevisionLugar
  activa: boolean
  creadoEn?: string
}

export function fotosDe(lugar: Pick<Lugar, 'foto' | 'fotos'>): FotoLugar[] {
  if (lugar.fotos?.length) return lugar.fotos
  if (lugar.foto) return [{ id: 'legado', ficha: lugar.foto, tarjeta: lugar.foto }]
  return []
}

export function fotoTarjeta(lugar: Pick<Lugar, 'foto' | 'fotos'>) {
  return fotosDe(lugar)[0]?.tarjeta || ''
}

export function fotoFicha(lugar: Pick<Lugar, 'foto' | 'fotos'>, indice = 0) {
  return fotosDe(lugar)[indice]?.ficha || ''
}

export function lugarPublico(lugar: Pick<Lugar, 'revision' | 'activa'>) {
  return lugar.revision === 'aprobada' && lugar.activa
}

export function horarioTexto(lugar: Pick<Lugar, 'dias' | 'horaDesde' | 'horaHasta'>) {
  const dias = DIAS.every(dia => lugar.dias.includes(dia)) ? 'Toda la semana' : lugar.dias.join(', ')

  return `${dias} · ${formatearHora(lugar.horaDesde)} - ${formatearHora(lugar.horaHasta)}`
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

export function coordenadasValidas(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

function parCoordenadas(latTexto: string | undefined, lngTexto: string | undefined) {
  if (latTexto === undefined || lngTexto === undefined) return null
  const lat = Number(latTexto)
  const lng = Number(lngTexto)
  return coordenadasValidas(lat, lng) ? { lat, lng } : null
}

export function coordenadasDeMapsUrl(value: string) {
  const texto = value.trim()
  if (!texto) return null

  const lugar = texto.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
  if (lugar) {
    const coords = parCoordenadas(lugar[1], lugar[2])
    if (coords) return coords
  }

  try {
    const url = new URL(texto)
    for (const clave of ['q', 'query', 'll', 'destination', 'center']) {
      const raw = url.searchParams.get(clave) || ''
      const par = raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
      if (par) {
        const coords = parCoordenadas(par[1], par[2])
        if (coords) return coords
      }
    }
  } catch {
    // El texto puede no ser una URL absoluta; se siguen buscando coordenadas en el enlace.
  }

  const centro = texto.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (centro) {
    const coords = parCoordenadas(centro[1], centro[2])
    if (coords) return coords
  }

  const camino = texto.match(/\/maps\/(?:place|search|dir)\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (camino) {
    const coords = parCoordenadas(camino[1], camino[2])
    if (coords) return coords
  }

  return null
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

export function minutos(hora: string): number {
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) return NaN

  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3))
}

export function coincideHorario(lugar: Pick<Lugar, 'dias' | 'horaDesde' | 'horaHasta'>, dia: string, hora: string): boolean {
  const hayDia = !dia || lugar.dias.includes(dia as Dia)

  if (!hora) return hayDia

  const desde = minutos(lugar.horaDesde)
  const hasta = minutos(lugar.horaHasta)
  const seleccionada = minutos(hora)

  if ([desde, hasta, seleccionada].some(Number.isNaN)) return false

  if (desde === hasta) return false

  if (desde < hasta) return hayDia && seleccionada >= desde && seleccionada < hasta

  if (seleccionada >= desde) return hayDia

  if (seleccionada < hasta) {
    if (!dia) return true

    const indice = DIAS.indexOf(dia as Dia)
    if (indice === -1) return false

    const diaAnterior = DIAS[(indice + DIAS.length - 1) % DIAS.length]
    return diaAnterior !== undefined && lugar.dias.includes(diaAnterior)
  }

  return false
}