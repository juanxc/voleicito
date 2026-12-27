import type { CheckinPublico } from '../../shared/checkin'

export default defineEventHandler(async (event): Promise<CheckinPublico[]> => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const lista = await listarCheckins()
  return lista.flatMap(({ lugarId, hasta, acepta, aprobadoEn, estado, fotoId }) =>
    estado === 'activo' && aprobadoEn !== null ? [{ lugarId, hasta, acepta, aprobadoEn, fotoId }] : [])
})
