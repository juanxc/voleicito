import { describe, expect, it } from 'vitest'
import { estadoCancha, horaLima, semanaLima, vence, MINUTO, type Checkin } from '../../shared/checkin'
import type { Dia } from '../../shared/lugar'

const cancha = { dias: ['Lunes'] as Dia[], horaDesde: '20:00', horaHasta: '22:00' }
const solicitud: Checkin = {
  id: '1', lugarId: 'inti', creado: 0, hasta: 120 * MINUTO, estado: 'pendiente',
  acepta: true, aprobadoEn: null, apodo: '', comentario: ''
}

describe('Actividad en hora peruana', () => {
  it('usa el día de Lima al cruzar la medianoche UTC', () => {
    const fecha = Date.parse('2026-12-29T01:00:00Z')
    expect(horaLima(fecha)).toBe('20:00')
    expect(semanaLima(fecha)).toBe(1200)
  })

  it.each([
    ['18:59', 'hoy'], ['19:00', 'pronto'], ['19:59', 'pronto'],
    ['20:00', 'horario'], ['21:59', 'horario'], ['22:00', 'fuera']
  ])('lunes a las %s muestra %s', (hora, esperado) => {
    const ahora = Date.parse('2026-12-28T' + hora + ':00-05:00')
    expect(estadoCancha(cancha, semanaLima(ahora)).tipo).toBe(esperado)
  })

  it('mantiene el juego del domingo hasta la madrugada del lunes', () => {
    const noche = { ...cancha, dias: ['Domingo'] as Dia[], horaHasta: '01:00' }
    expect(estadoCancha(noche, 59).tipo).toBe('horario')
    expect(estadoCancha(noche, 60).tipo).toBe('fuera')
  })

  it('prioriza la confirmación incluso fuera del horario habitual', () => {
    expect(estadoCancha(cancha, 0, { ...solicitud, aprobadoEn: 1 }).tipo).toBe('jugando')
  })
})

describe('Vencimiento de check-ins', () => {
  it('limita la espera a 30 minutos o al fin del juego', () => {
    expect(vence(solicitud)).toBe(30 * MINUTO)
    expect(vence({ ...solicitud, hasta: 5 * MINUTO })).toBe(5 * MINUTO)
  })
  it('solo el activo conserva la hora de fin', () => {
    expect(vence({ ...solicitud, estado: 'activo' })).toBe(solicitud.hasta)
    expect(vence({ ...solicitud, estado: 'rechazado' })).toBe(0)
    expect(vence({ ...solicitud, estado: 'finalizado' })).toBe(0)
  })
})
