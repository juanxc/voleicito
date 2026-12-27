import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { MINUTO, vence, type AccionCheckin, type Checkin } from '../../shared/checkin'
import { borrarFotoCheckin } from './foto-checkin'
import { usaNeon } from './config'
import { sqlNeon, asegurarEsquema } from './neon'

const archivo = join(process.cwd(), '.data', 'checkins.json')
let cola = Promise.resolve()

async function leerLocal(): Promise<Checkin[]> {
  try {
    return JSON.parse(await readFile(archivo, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

function modificarLocal(cambio: (lista: Checkin[]) => void) {
  const tarea = cola.then(async () => {
    const lista = await leerLocal()
    cambio(lista)
    await mkdir(join(process.cwd(), '.data'), { recursive: true })
    await writeFile(archivo + '.tmp', JSON.stringify(lista))
    await rename(archivo + '.tmp', archivo)
  })
  cola = tarea.catch(() => {})
  return tarea
}

export async function listarCheckins() {
  const ahora = Date.now()
  if (!usaNeon()) return (await leerLocal()).filter(c => vence(c) > ahora)
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`
    SELECT c.datos FROM checkins c JOIN lugares l ON l.id = c.lugar_id
    WHERE l.activa AND l.revision = 'aprobada' AND c.vence > ${ahora}
    ORDER BY c.creado DESC`
  return filas.map(f => f.datos as Checkin)
}

function conflicto(): never {
  throw createError({ statusCode: 409, statusMessage: 'Check-in no disponible' })
}

export async function checkinAnterior(lugarId: string): Promise<Checkin | undefined> {
  if (!usaNeon()) return (await leerLocal()).find(c => c.lugarId === lugarId)
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`SELECT datos FROM checkins WHERE lugar_id = ${lugarId}`
  return filas[0]?.datos as Checkin | undefined
}

export function validarDisponibilidad(anterior: Checkin | undefined, ahora: number) {
  if (anterior && (vence(anterior) > ahora || anterior.creado > ahora - 2 * MINUTO)) conflicto()
}

// Un registro por cancha. Solo puede reemplazarse al vencer y tras dos minutos.
export async function solicitarCheckin(datos: Pick<Checkin, 'lugarId' | 'hasta' | 'acepta' | 'nombre' | 'comentario' | 'fotoId'>) {
  const c: Checkin = { ...datos, id: randomUUID(), creado: Date.now(), estado: 'pendiente', aprobadoEn: null }
  if (c.hasta <= c.creado) conflicto()
  const limite = c.creado - 2 * MINUTO
  if (!usaNeon()) return modificarLocal(lista => {
    const anterior = lista.findIndex(f => f.lugarId === c.lugarId)
    const fila = lista[anterior]
    validarDisponibilidad(fila, c.creado)
    if (fila) lista.splice(anterior, 1)
    lista.unshift(c)
  })
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`
    INSERT INTO checkins (lugar_id, creado, vence, datos)
    SELECT id, ${c.creado}, ${vence(c)}, ${JSON.stringify(c)}::jsonb
    FROM lugares WHERE id = ${c.lugarId} AND activa AND revision = 'aprobada'
    ON CONFLICT (lugar_id) DO UPDATE SET creado = excluded.creado, vence = excluded.vence, datos = excluded.datos
    WHERE checkins.vence <= ${c.creado} AND checkins.creado <= ${limite}
    RETURNING lugar_id`
  if (!filas.length) conflicto()
}

export async function moderarCheckin(id: string, accion: AccionCheckin) {
  const ahora = Date.now()
  const estado = accion === 'finalizar' ? 'activo' : 'pendiente'
  const cambios = accion === 'aprobar'
    ? { estado: 'activo' as const, aprobadoEn: ahora }
    : { estado: accion === 'rechazar' ? 'rechazado' as const : 'finalizado' as const }
  if (!usaNeon()) {
    let fotoId: string | undefined
    await modificarLocal(lista => {
      const c = lista.find(f => f.id === id)
      if (!c || c.estado !== estado || vence(c) <= ahora) conflicto()
      Object.assign(c, cambios)
      if (accion !== 'aprobar') fotoId = c.fotoId
    })
    if (fotoId) await borrarFotoCheckin(fotoId)
    return
  }
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`
    UPDATE checkins SET datos = datos || ${JSON.stringify(cambios)}::jsonb,
      vence = CASE WHEN ${accion === 'aprobar'} THEN (datos->>'hasta')::bigint ELSE 0 END
    WHERE datos->>'id' = ${id} AND datos->>'estado' = ${estado} AND vence > ${ahora}
    RETURNING datos->>'fotoId' AS foto`
  if (!filas.length) conflicto()
  if (accion !== 'aprobar' && filas[0]?.foto) await borrarFotoCheckin(String(filas[0].foto))
}

export async function quitarCheckin(lugarId: string) {
  let fotoId: string | undefined
  if (!usaNeon()) {
    await modificarLocal(lista => {
      const indice = lista.findIndex(c => c.lugarId === lugarId)
      if (indice >= 0) fotoId = lista.splice(indice, 1)[0]?.fotoId
    })
  } else {
    await asegurarEsquema()
    const sql = sqlNeon()
    const filas = await sql`DELETE FROM checkins WHERE lugar_id = ${lugarId} RETURNING datos->>'fotoId' AS foto`
    fotoId = filas[0]?.foto as string | undefined
  }
  if (fotoId) await borrarFotoCheckin(fotoId)
}
