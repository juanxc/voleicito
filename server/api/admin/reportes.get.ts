import { usaNeon } from '../../utils/config'
import { asegurarEsquema, sqlNeon } from '../../utils/neon'

export default defineEventHandler(async event => {
  exigirEdicion(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!usaNeon()) {
    const lugares = await readLugares(event)
    return lugares.flatMap(l => l.reportes.map(r => ({ ...r, lugarId: l.id, nombre: l.nombre })))
  }
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`
    SELECT r.id, r.lugar_id, l.nombre, r.motivo, r.detalle, r.creado_en, r.leido, r.atendido
    FROM reportes r JOIN lugares l ON l.id = r.lugar_id ORDER BY r.creado_en DESC`
  return filas.map(f => ({
    id: String(f.id), lugarId: String(f.lugar_id), nombre: String(f.nombre),
    motivo: String(f.motivo), detalle: String(f.detalle || ''),
    creadoEn: new Date(String(f.creado_en)).toISOString(),
    leido: Boolean(f.leido), atendido: Boolean(f.atendido)
  }))
})
