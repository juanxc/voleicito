import { neon } from '@neondatabase/serverless'
import { configServidor } from './config'

let esquemaListo = false

export function sqlNeon() {
  const url = configServidor().databaseUrl
  if (!url) {
    throw createError({ statusCode: 503, statusMessage: 'Falta la conexión de la base' })
  }
  return neon(url)
}

export async function asegurarEsquema() {
  if (esquemaListo) return
  const sql = sqlNeon()
  await sql`
    CREATE TABLE IF NOT EXISTS lugares (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      direccion TEXT NOT NULL,
      distrito TEXT NOT NULL,
      dias JSONB NOT NULL,
      hora_desde TEXT NOT NULL,
      hora_hasta TEXT NOT NULL,
      nivel TEXT NOT NULL,
      superficie TEXT NOT NULL,
      fotos JSONB NOT NULL DEFAULT '[]'::jsonb,
      organiza TEXT NOT NULL DEFAULT '',
      tiktok TEXT NOT NULL DEFAULT '',
      maps_url TEXT NOT NULL DEFAULT '',
      lat DOUBLE PRECISION,
      lng DOUBLE PRECISION,
      revision TEXT NOT NULL DEFAULT 'pendiente',
      activa BOOLEAN NOT NULL DEFAULT FALSE,
      upload_token TEXT,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS reportes (
      id TEXT PRIMARY KEY,
      lugar_id TEXT NOT NULL REFERENCES lugares(id) ON DELETE CASCADE,
      motivo TEXT NOT NULL,
      detalle TEXT NOT NULL DEFAULT '',
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      leido BOOLEAN NOT NULL DEFAULT FALSE,
      atendido BOOLEAN NOT NULL DEFAULT FALSE
    )
  `
  await sql`ALTER TABLE reportes ADD COLUMN IF NOT EXISTS leido BOOLEAN NOT NULL DEFAULT FALSE`
  await sql`ALTER TABLE reportes ADD COLUMN IF NOT EXISTS atendido BOOLEAN NOT NULL DEFAULT FALSE`
  await sql`CREATE TABLE IF NOT EXISTS checkins (
    lugar_id TEXT PRIMARY KEY REFERENCES lugares(id) ON DELETE CASCADE,
    creado BIGINT NOT NULL,
    vence BIGINT NOT NULL,
    datos JSONB NOT NULL
  )`
  esquemaListo = true
}
