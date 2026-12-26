import { describe, it, expect } from 'vitest'
import { formatearHora } from '../../shared/lugar'

describe('formatearHora', () => {
  it('debería formatear la hora correctamente', () => {
    const hora = '17:00'

    const horaFormateada = formatearHora(hora)
    
    expect(horaFormateada).toBe('5:00 PM')
  })
})