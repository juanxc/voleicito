import { describe, it, expect } from 'vitest'
import { formatearHora } from '../../shared/lugar'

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