import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { H3Event } from 'h3'
import {
  mapsUrlDesdeCoordenadas,
  type Dia,
  type FotoLugar,
  type Lugar,
  type Nivel,
  type ReporteLugar,
  type RevisionLugar,
  type Superficie
} from '../../shared/lugar'
import { usaNeon } from './config'
import { claveFoto, guardarObjeto } from './fotos-store'
import { convertirFoto } from './imagen'
import { asegurarEsquema, sqlNeon } from './neon'

export type FotoGuardada = {
  id: string
  fichaKey: string
  tarjetaKey: string
  legado?: string
}

export type LugarGuardado = {
  id: string
  nombre: string
  direccion: string
  distrito: string
  dias: Dia[]
  horaDesde: string
  horaHasta: string
  nivel: Nivel
  superficie: Superficie
  fotos: FotoGuardada[]
  organiza: string
  tiktok: string
  mapsUrl: string
  lat: number | null
  lng: number | null
  reportes: ReporteLugar[]
  revision: RevisionLugar
  activa: boolean
  uploadToken: string | null
  creadoEn?: string
}

type LugarAntiguo = Partial<LugarGuardado> & {
  foto?: string
  horaDesde?: string
  horaHasta?: string
}

const archivoLocal = join(process.cwd(), '.data', 'lugares-app.json')
const archivoOrigen = join(process.cwd(), '.data', 'lugares.json')
let colaLocal = Promise.resolve()
let importacionLocal: Promise<void> | null = null

function urlFoto({ id: fotoId, legado }: FotoGuardada, variante: 'ficha' | 'tarjeta') {
  if (legado === '/canchas/lospinos.jpg') return '/canchas/lospinos-' + variante + '.webp'
  if (legado) return legado
  return `/fotos/${fotoId}/${variante}`
}

export function presentarLugar(lugar: LugarGuardado): Lugar {
  const fotos: FotoLugar[] = lugar.fotos.map((foto) => ({
    id: foto.id,
    ficha: urlFoto(foto, 'ficha'),
    tarjeta: urlFoto(foto, 'tarjeta')
  }))
  return {
    id: lugar.id,
    nombre: lugar.nombre,
    direccion: lugar.direccion,
    distrito: lugar.distrito,
    dias: lugar.dias,
    horaDesde: lugar.horaDesde,
    horaHasta: lugar.horaHasta,
    nivel: lugar.nivel,
    superficie: lugar.superficie,
    foto: fotos[0]?.tarjeta || '',
    fotos,
    organiza: lugar.organiza,
    tiktok: lugar.tiktok,
    mapsUrl: lugar.mapsUrl,
    lat: lugar.lat,
    lng: lugar.lng,
    reportes: lugar.reportes,
    revision: lugar.revision,
    activa: lugar.activa,
    creadoEn: lugar.creadoEn || ''
  }
}

function normalizarReporte(raw: Partial<ReporteLugar>): ReporteLugar {
  return {
    id: String(raw.id || ''),
    motivo: String(raw.motivo || ''),
    detalle: String(raw.detalle || ''),
    creadoEn: String(raw.creadoEn || ''),
    leido: Boolean(raw.leido),
    atendido: Boolean(raw.atendido)
  }
}

function normalizar(raw: LugarAntiguo): LugarGuardado {
  const fotos = Array.isArray(raw.fotos)
    ? raw.fotos
    : raw.foto
      ? [{ id: randomUUID(), fichaKey: '', tarjetaKey: '', legado: raw.foto }]
      : []
  return {
    id: String(raw.id || randomUUID()),
    nombre: String(raw.nombre || ''),
    direccion: String(raw.direccion || ''),
    distrito: String(raw.distrito || ''),
    dias: (raw.dias || []) as Dia[],
    horaDesde: String(raw.horaDesde || ''),
    horaHasta: String(raw.horaHasta || ''),
    nivel: (raw.nivel || 'Barrio') as Nivel,
    superficie: (raw.superficie || 'losa') as Superficie,
    fotos,
    organiza: String(raw.organiza || ''),
    tiktok: String(raw.tiktok || ''),
    mapsUrl:
      raw.mapsUrl ||
      (raw.lat != null && raw.lng != null ? mapsUrlDesdeCoordenadas(raw.lat, raw.lng) : ''),
    lat: raw.lat ?? null,
    lng: raw.lng ?? null,
    reportes: Array.isArray(raw.reportes) ? raw.reportes.map((reporte) => normalizarReporte(reporte)) : [],
    revision: raw.revision === 'pendiente' ? 'pendiente' : 'aprobada',
    activa: raw.activa !== false,
    uploadToken: raw.uploadToken || null,
    creadoEn: String(raw.creadoEn || '')
  }
}

async function leerJson(ruta: string) {
  try {
    return JSON.parse(await readFile(ruta, 'utf8')) as LugarAntiguo[]
  } catch {
    return null
  }
}

async function escribirLocal(lugares: LugarGuardado[]) {
  colaLocal = colaLocal.then(async () => {
    await mkdir(dirname(archivoLocal), { recursive: true })
    await writeFile(archivoLocal, JSON.stringify(lugares, null, 2))
  })
  await colaLocal
}

async function archivoPublico(ruta: string) {
  const relativa = ruta.replace(/^\//, '')
  try {
    return await readFile(join(process.cwd(), 'public', relativa))
  } catch {
    return null
  }
}

async function materializarFoto(event: H3Event | null, lugarId: string, foto: FotoGuardada) {
  if (!foto.legado || !event) return foto
  if (foto.legado.endsWith('.svg')) return foto
  const original = await archivoPublico(foto.legado)
  if (!original) return foto
  const convertida = await convertirFoto(event, original)
  const fotoId = foto.id || randomUUID()
  const fichaKey = claveFoto(lugarId, fotoId, 'ficha')
  const tarjetaKey = claveFoto(lugarId, fotoId, 'tarjeta')
  await guardarObjeto(fichaKey, convertida.ficha)
  await guardarObjeto(tarjetaKey, convertida.tarjeta)
  return { id: fotoId, fichaKey, tarjetaKey }
}

async function importarOrigen(event: H3Event | null) {
  const origen = await leerJson(archivoOrigen)
  if (!origen?.length) return [] as LugarGuardado[]
  const lugares: LugarGuardado[] = []
  for (const item of origen) {
    const lugar = normalizar({ ...item, revision: 'aprobada', activa: true })
    const fotos: FotoGuardada[] = []
    for (const foto of lugar.fotos) {
      fotos.push(await materializarFoto(event, lugar.id, foto))
    }
    lugares.push({ ...lugar, fotos, revision: 'aprobada', activa: true, uploadToken: null })
  }
  return lugares
}

async function asegurarLocal(event: H3Event | null) {
  if (!importacionLocal) {
    importacionLocal = (async () => {
      const actual = await leerJson(archivoLocal)
      if (actual) return
      const importados = await importarOrigen(event)
      await escribirLocal(importados)
    })().catch((error) => {
      importacionLocal = null
      throw error
    })
  }
  await importacionLocal
}

function filaALugar(fila: Record<string, unknown>, reportes: ReporteLugar[]): LugarGuardado {
  return {
    id: String(fila.id),
    nombre: String(fila.nombre),
    direccion: String(fila.direccion),
    distrito: String(fila.distrito),
    dias: fila.dias as Dia[],
    horaDesde: String(fila.hora_desde),
    horaHasta: String(fila.hora_hasta),
    nivel: fila.nivel as Nivel,
    superficie: fila.superficie as Superficie,
    fotos: (fila.fotos || []) as FotoGuardada[],
    organiza: String(fila.organiza || ''),
    tiktok: String(fila.tiktok || ''),
    mapsUrl: String(fila.maps_url || ''),
    lat: fila.lat == null ? null : Number(fila.lat),
    lng: fila.lng == null ? null : Number(fila.lng),
    reportes,
    revision: fila.revision === 'pendiente' ? 'pendiente' : 'aprobada',
    activa: Boolean(fila.activa),
    uploadToken: fila.upload_token ? String(fila.upload_token) : null,
    creadoEn: fila.creado_en ? new Date(String(fila.creado_en)).toISOString() : ''
  }
}

async function reportesDe(lugarId: string) {
  const sql = sqlNeon()
  const filas = await sql`SELECT id, motivo, detalle, creado_en, leido, atendido FROM reportes WHERE lugar_id = ${lugarId} ORDER BY creado_en`
  return filas.map((fila) => ({
    id: String(fila.id),
    motivo: String(fila.motivo),
    detalle: String(fila.detalle || ''),
    creadoEn: new Date(String(fila.creado_en)).toISOString(),
    leido: Boolean(fila.leido),
    atendido: Boolean(fila.atendido)
  }))
}

async function leerNeon(): Promise<LugarGuardado[]> {
  await asegurarEsquema()
  const sql = sqlNeon()
  const filas = await sql`SELECT * FROM lugares ORDER BY creado_en`
  const lugares: LugarGuardado[] = []
  for (const fila of filas) {
    lugares.push(filaALugar(fila as Record<string, unknown>, await reportesDe(String(fila.id))))
  }
  return lugares
}

async function importarNeonSiVacio(event: H3Event | null) {
  await asegurarEsquema()
  const sql = sqlNeon()
  const cuenta = await sql`SELECT COUNT(*)::int AS total FROM lugares`
  if (Number(cuenta[0]?.total || 0) > 0) return
  if (!process.versions?.node) return
  const importados = await importarOrigen(event)
  for (const lugar of importados) {
    await guardarLugar(lugar)
    for (const reporte of lugar.reportes) {
      await sql`
        INSERT INTO reportes (id, lugar_id, motivo, detalle, creado_en, leido, atendido)
        VALUES (${reporte.id}, ${lugar.id}, ${reporte.motivo}, ${reporte.detalle}, ${reporte.creadoEn}, ${Boolean(reporte.leido)}, ${Boolean(reporte.atendido)})
      `
    }
  }
}

async function asegurarReportesLocales() {
  if (!process.versions?.node) return
  const origen = (await leerJson(archivoLocal)) || (await leerJson(archivoOrigen)) || []
  if (!origen.length) return
  await asegurarEsquema()
  const sql = sqlNeon()
  for (const item of origen) {
    const lugarId = String(item.id || '')
    if (!lugarId || !Array.isArray(item.reportes) || item.reportes.length === 0) continue
    const existe = await sql`SELECT id FROM lugares WHERE id = ${lugarId}`
    if (!existe.length) continue
    for (const reporte of item.reportes) {
      if (!reporte?.id || !reporte.motivo) continue
      await sql`
        INSERT INTO reportes (id, lugar_id, motivo, detalle, creado_en, leido, atendido)
        VALUES (
          ${reporte.id},
          ${lugarId},
          ${reporte.motivo},
          ${reporte.detalle || ''},
          ${reporte.creadoEn || new Date().toISOString()},
          ${Boolean(reporte.leido)},
          ${Boolean(reporte.atendido)}
        )
        ON CONFLICT (id) DO NOTHING
      `
    }
  }
}

export async function readLugares(event?: H3Event): Promise<LugarGuardado[]> {
  if (usaNeon()) {
    await importarNeonSiVacio(event || null)
    await asegurarReportesLocales()
    return await leerNeon()
  }
  if (!process.versions?.node) {
    throw createError({ statusCode: 503, statusMessage: 'Falta NUXT_DATABASE_URL' })
  }
  await asegurarLocal(event || null)
  return ((await leerJson(archivoLocal)) || []).map((item) => normalizar(item))
}

export function claveNombre(nombre: string) {
  return nombre.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
}

export async function nombreYaUsado(nombre: string, exceptoId?: string, event?: H3Event) {
  const clave = claveNombre(nombre)
  const lugares = await readLugares(event)
  return lugares.some((lugar) => lugar.id !== exceptoId && claveNombre(lugar.nombre) === clave)
}

export async function findLugar(id: string, event?: H3Event) {
  const lugares = await readLugares(event)
  return lugares.find((lugar) => lugar.id === id) || null
}

export async function findFoto(fotoId: string, event?: H3Event) {
  // Las fotos no necesitan traer las demás canchas ni consultar sus reportes.
  if (usaNeon()) {
    await asegurarEsquema()
    const sql = sqlNeon()
    const filas = await sql`
      SELECT revision, activa, f AS foto FROM lugares
      CROSS JOIN LATERAL jsonb_array_elements(fotos) AS f
      WHERE f->>'id' = ${fotoId} LIMIT 1`
    const fila = filas[0]
    if (!fila) return null
    return {
      lugar: { revision: fila.revision as RevisionLugar, activa: Boolean(fila.activa) },
      foto: fila.foto as FotoGuardada
    }
  }
  const lugares = await readLugares(event)
  for (const lugar of lugares) {
    const foto = lugar.fotos.find((item) => item.id === fotoId)
    if (foto) return { lugar, foto }
  }
  return null
}

export async function guardarLugar(lugar: LugarGuardado) {
  if (usaNeon()) {
    await asegurarEsquema()
    const sql = sqlNeon()
    await sql`
      INSERT INTO lugares (
        id, nombre, direccion, distrito, dias, hora_desde, hora_hasta, nivel, superficie,
        fotos, organiza, tiktok, maps_url, lat, lng, revision, activa, upload_token
      ) VALUES (
        ${lugar.id}, ${lugar.nombre}, ${lugar.direccion}, ${lugar.distrito}, ${JSON.stringify(lugar.dias)},
        ${lugar.horaDesde}, ${lugar.horaHasta}, ${lugar.nivel}, ${lugar.superficie}, ${JSON.stringify(lugar.fotos)},
        ${lugar.organiza}, ${lugar.tiktok}, ${lugar.mapsUrl}, ${lugar.lat}, ${lugar.lng},
        ${lugar.revision}, ${lugar.activa}, ${lugar.uploadToken}
      )
      ON CONFLICT (id) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        direccion = EXCLUDED.direccion,
        distrito = EXCLUDED.distrito,
        dias = EXCLUDED.dias,
        hora_desde = EXCLUDED.hora_desde,
        hora_hasta = EXCLUDED.hora_hasta,
        nivel = EXCLUDED.nivel,
        superficie = EXCLUDED.superficie,
        fotos = EXCLUDED.fotos,
        organiza = EXCLUDED.organiza,
        tiktok = EXCLUDED.tiktok,
        maps_url = EXCLUDED.maps_url,
        lat = EXCLUDED.lat,
        lng = EXCLUDED.lng,
        revision = EXCLUDED.revision,
        activa = EXCLUDED.activa,
        upload_token = EXCLUDED.upload_token
    `
    return
  }
  const lugares = await readLugares()
  const indice = lugares.findIndex((item) => item.id === lugar.id)
  if (indice === -1) lugares.push(lugar)
  else lugares[indice] = lugar
  await escribirLocal(lugares)
}

export async function actualizarReporte(
  reporteId: string,
  cambios: { leido?: boolean; atendido?: boolean },
  event?: H3Event
) {
  const lugares = await readLugares(event)
  for (const lugar of lugares) {
    const reporte = lugar.reportes.find((item) => item.id === reporteId)
    if (!reporte) continue
    if (cambios.leido !== undefined) reporte.leido = cambios.leido
    if (cambios.atendido !== undefined) reporte.atendido = cambios.atendido
    if (usaNeon()) {
      const sql = sqlNeon()
      await sql`
        UPDATE reportes
        SET leido = ${reporte.leido}, atendido = ${reporte.atendido}
        WHERE id = ${reporteId}
      `
    } else {
      await escribirLocal(lugares)
    }
    return reporte
  }
  return null
}

export async function agregarReporte(lugarId: string, reporte: ReporteLugar) {
  if (usaNeon()) {
    const sql = sqlNeon()
    await sql`
      INSERT INTO reportes (id, lugar_id, motivo, detalle, creado_en, leido, atendido)
      VALUES (${reporte.id}, ${lugarId}, ${reporte.motivo}, ${reporte.detalle}, ${reporte.creadoEn}, ${Boolean(reporte.leido)}, ${Boolean(reporte.atendido)})
    `
    return
  }
  const lugares = await readLugares()
  const lugar = lugares.find((item) => item.id === lugarId)
  if (!lugar) return
  lugar.reportes.push(reporte)
  await escribirLocal(lugares)
}
