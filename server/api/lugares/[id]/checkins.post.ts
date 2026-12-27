import { MAX_DURACION } from '../../../../shared/checkin'
import { lugarPublico } from '../../../../shared/lugar'
import { FOTO_MAX_BYTES } from '../../../utils/imagen'

export default defineEventHandler(async event => {
  const id = getRouterParam(event, 'id')
  if (Number(getRequestHeader(event, 'content-length')) > FOTO_MAX_BYTES + 16_384) {
    throw createError({ statusCode: 413, statusMessage: 'La foto supera 7 MB' })
  }
  const parts = await readMultipartFormData(event)
  const campo = (name: string) => parts?.find(p => p.name === name && !p.filename)?.data.toString('utf8').trim() ?? ''
  const hasta = Number(campo('hasta'))
  const acepta = campo('acepta')
  const nombre = campo('nombre')
  const comentario = campo('comentario')
  const ahora = Date.now()
  const archivos = parts?.filter(p => p.filename) ?? []
  if (!id || !Number.isSafeInteger(hasta) || hasta <= ahora || hasta > ahora + MAX_DURACION ||
      !['si', 'no'].includes(acepta) || nombre.length > 40 || comentario.length > 200 ||
      archivos.length > 1 || archivos.some(p => p.name !== 'foto')) {
    throw createError({ statusCode: 400, statusMessage: 'Datos de check-in no válidos' })
  }
  const foto = leerFoto(parts, archivos.length > 0)
  const lugar = await findLugar(id, event)
  if (!lugar || !lugarPublico(lugar)) {
    throw createError({ statusCode: 404, statusMessage: 'Cancha no disponible' })
  }
  const anterior = await checkinAnterior(id)
  validarDisponibilidad(anterior, Date.now())
  const fotoId = foto ? await guardarFotoCheckin(event, foto.data) : undefined
  try {
    await solicitarCheckin({ lugarId: id, hasta, acepta: acepta === 'si', nombre, comentario, fotoId })
  } catch (error) {
    if (fotoId) await borrarFotoCheckin(fotoId)
    throw error
  }
  if (anterior?.fotoId) await borrarFotoCheckin(anterior.fotoId)
  setResponseStatus(event, 201)
  return { ok: true }
})
