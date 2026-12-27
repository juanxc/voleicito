import { DIAS, formatearHora, type Lugar } from './lugar'

export type CheckinPublico = {
  lugarId: string
  hasta: number
  acepta: boolean
  aprobadoEn: number
  fotoId?: string
}

export type Checkin = Omit<CheckinPublico, 'aprobadoEn'> & {
  id: string
  creado: number
  nombre?: string
  apodo?: string // Solicitudes anteriores.
  comentario: string
  aprobadoEn: number | null
  estado: 'pendiente' | 'activo' | 'rechazado' | 'finalizado'
}

export type AccionCheckin = 'aprobar' | 'rechazar' | 'finalizar'
export const MINUTO = 60_000
export const MAX_DURACION = 240 * MINUTO

export function vence(c: Checkin) {
  if (c.estado === 'pendiente') return Math.min(c.hasta, c.creado + 30 * MINUTO)
  return c.estado === 'activo' ? c.hasta : 0
}

const formatoHora = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
})

export function horaLima(fecha: number) {
  return formatoHora.format(fecha)
}

const reloj = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Lima', weekday: 'short', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
})

export function semanaLima(fecha: number) {
  const partes = Object.fromEntries(reloj.formatToParts(fecha).map(p => [p.type, p.value]))
  const dia = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(partes.weekday ?? '')
  return dia * 1440 + Number(partes.hour) * 60 + Number(partes.minute)
}

function minutos(hora: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)
    ? Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3)) : NaN
}

export function estadoCancha(lugar: Pick<Lugar, 'dias' | 'horaDesde' | 'horaHasta'>, semana: number, activo?: CheckinPublico) {
  if (activo) return { tipo: 'jugando', texto: 'Jugando ahora', detalle: 'Hasta las ' + formatearHora(horaLima(activo.hasta)) }
  const inicio = minutos(lugar.horaDesde)
  const fin = minutos(lugar.horaHasta)
  const duracion = (fin - inicio + 1440) % 1440
  let faltan = Infinity
  let proximo = ''
  for (const dia of lugar.dias) {
    const indice = DIAS.indexOf(dia)
    if (indice < 0 || !duracion) continue
    const transcurrido = (semana - (indice * 1440 + inicio) + 10080) % 10080
    if (transcurrido < duracion) {
      return { tipo: 'horario', texto: 'En horario de juego', detalle: 'Sin confirmar' }
    }
    if (10080 - transcurrido < faltan) {
      faltan = 10080 - transcurrido
      proximo = dia
    }
  }
  const hora = formatearHora(lugar.horaDesde)
  if (faltan <= 60) return { tipo: 'pronto', texto: 'Empieza pronto', detalle: 'En ' + faltan + ' min' }
  if (semana % 1440 + faltan < 1440) return { tipo: 'hoy', texto: 'Juegan hoy', detalle: 'Desde las ' + hora }
  return { tipo: 'fuera', texto: 'Fuera de horario', detalle: proximo ? proximo + ' · ' + hora : '' }
}
