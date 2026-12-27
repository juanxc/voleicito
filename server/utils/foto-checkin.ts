import { randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'
import { borrarObjeto, guardarObjeto } from './fotos-store'
import { convertirFoto } from './imagen'

export function claveCheckin(id: string, variante: 'mini' | 'grande') {
  return 'checkins/' + id + '-' + variante + '.webp'
}

export async function borrarFotoCheckin(id: string) {
  // La moderación ya se guardó aunque falle la limpieza del bucket.
  await Promise.allSettled([borrarObjeto(claveCheckin(id, 'mini')), borrarObjeto(claveCheckin(id, 'grande'))])
}

export async function guardarFotoCheckin(event: H3Event, data: Buffer) {
  const id = randomUUID()
  const foto = await convertirFoto(event, data, 'checkin')
  try {
    await guardarObjeto(claveCheckin(id, 'mini'), foto.tarjeta)
    await guardarObjeto(claveCheckin(id, 'grande'), foto.ficha)
    return id
  } catch (error) {
    await borrarFotoCheckin(id)
    throw error
  }
}
