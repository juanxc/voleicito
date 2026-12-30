import { describe, it, expect } from 'vitest'
import { formatearHora, horarioTexto, DIAS, coincideHorario, type Dia } from '../../shared/lugar'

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

describe('coincideHorario', () => {
  const cancha = {
    dias: ['Domingo'] as Dia[],
    horaDesde: '20:00',
    horaHasta: '01:00',
  }

  it.each([
    ['', '00:30', true],
    ['Domingo', '19:30', false],
    ['Domingo', '20:00', true],
    ['Domingo', '23:30', true],
    ['Lunes', '00:00', true],
    ['Lunes', '00:30', true],
    ['Lunes', '01:00', false],
    ['Martes', '00:30', false],
    ['Domingo', '00:30', false]
  ])('debería evaluar el día %s a las %s como %s', (dia, hora, esperado) => {
    expect(coincideHorario(cancha, dia, hora)).toBe(esperado)
  })

  describe('horario regular', () => {
    const canchaRegular = {
      dias: ['Lunes','Jueves'] as Dia[],
      horaDesde: '17:00',
      horaHasta: '22:00',
    }

    it.each([
      ['Lunes', '16:30', false],
      ['Lunes', '17:00', true],
      ['Lunes', '20:00', true],
      ['Lunes', '22:00', false],
      ['Martes', '20:00', false],
      ['Jueves', '', true],
      ['', '18:00', true],
      ['', '', true]
    ])('debería evaluar el día %s a las %s como %s', (dia, hora, esperado) => {
      expect(coincideHorario(canchaRegular, dia, hora)).toBe(esperado)
    })
  })

  describe('Mismo horario de apertura y cierre', () => {
    const canchaIdentical = {
      dias: ['Lunes','Jueves'] as Dia[],
      horaDesde: '17:00',
      horaHasta: '17:00',
    }

    it.each([
      ['Lunes', '17:00', false],
      ['Jueves', '17:00', false],
      ['Martes', '17:00', false],
      ['Viernes', '17:00', false],
      ['', '17:00', false],
      ['', '', true]
    ])('debería evaluar el día %s a las %s como %s', (dia, hora, esperado) => {
      expect(coincideHorario(canchaIdentical, dia, hora)).toBe(esperado)
    })
  })

  describe('Hora seleccionada inválida', () => {
    const canchaInvalid = {
      dias: ['Lunes','Jueves'] as Dia[],
      horaDesde: '17:00',
      horaHasta: '22:00',
    }

    it.each([
      ['Lunes', '25:00', false],
      ['Jueves', '24:00', false],
      ['Jueves', '17:60', false],
      ['Lunes', 'abc', false],
      ['', '99:99', false],
      ['', '', true]
    ])('debería evaluar el día %s a las %s como %s', (dia, hora, esperado) => {
      expect(coincideHorario(canchaInvalid, dia, hora)).toBe(esperado)
    })
  })

  describe('Hora de cierre inválida', () => {
    const canchaInvalid = {
      dias: ['Lunes','Jueves'] as Dia[],
      horaDesde: '17:00',
      horaHasta: 'xx',
    }

    it.each([
      ['Lunes', '17:00', false],
      ['Jueves', '17:00', false],
      ['Martes', '17:00', false],
      ['Viernes', '17:00', false],
      ['', '17:00', false],
      ['', '', true]
    ])('debería evaluar el día %s a las %s como %s', (dia, hora, esperado) => {
      expect(coincideHorario(canchaInvalid, dia, hora)).toBe(esperado)
    })
  })
})