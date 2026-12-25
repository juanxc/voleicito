import { randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'
import { claveFoto, guardarObjeto } from './fotos-store'
import { convertirFoto } from './imagen'
import type { FormPart } from './lugar-form'
import type { FotoGuardada, LugarGuardado } from './lugares-store'
import { guardarLugar } from './lugares-store'

export async function agregarFotoConvertida(event: H3Event, lugar: LugarGuardado, upload: FormPart) {
  if (lugar.fotos.length >= 3) {
    throw createError({ statusCode: 400, statusMessage: 'Cada cancha admite hasta 3 fotos' })
  }
  const convertida = await convertirFoto(event, upload.data)
  const fotoId = randomUUID()
  const foto: FotoGuardada = {
    id: fotoId,
    fichaKey: claveFoto(lugar.id, fotoId, 'ficha'),
    tarjetaKey: claveFoto(lugar.id, fotoId, 'tarjeta')
  }
  await guardarObjeto(foto.fichaKey, convertida.ficha)
  await guardarObjeto(foto.tarjetaKey, convertida.tarjeta)
  lugar.fotos.push(foto)
  await guardarLugar(lugar)
  return foto
}
