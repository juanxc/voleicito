import { describe, it, expect } from 'vitest'
import { formatearHora, horarioTexto, DIAS } from '../../shared/lugar'

describe('formatearHora', () => {
  it.each([
    ['00:00', '12:00 AM'],
    ['08:30', '8:30 AM'],
    ['12:00', '12:00 PM'],
    ['13:00', '1:00 PM'],
    ['17:00', '5:00 PM'],
    ['21:30', '9:30 PM'],
    ['23:30', '11:30 PM'],
    ['', '']
  ])('debería formatear la hora %s como %s correctamente', (hora, esperado) => {
    expect(formatearHora(hora)).toBe(esperado)
  })
})

describe('horarioTexto', () => {
  it('debería mostrar toda la semana cuando se seleccionan todos los días', () => {
    expect(horarioTexto({ dias: [...DIAS], horaDesde: '10:00', horaHasta: '12:00' })).toBe('Toda la semana · 10:00 AM - 12:00 PM')
  })

  it('debería mostrar los días seleccionados cuando se seleccionan algunos días', () => {
    expect(horarioTexto({ dias: DIAS.slice(0, 5), horaDesde: '10:00', horaHasta: '12:00' })).toBe('Lunes, Martes, Miércoles, Jueves, Viernes · 10:00 AM - 12:00 PM')
  })
})