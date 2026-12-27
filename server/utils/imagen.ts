import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { H3Event } from 'h3'

const execFileAsync = promisify(execFile)

export const FOTO_MAX_BYTES = 7_000_000
export const ANCHO_FICHA = 1600
export const ALTO_FICHA = 1200
export const ANCHO_TARJETA = 640
export const ALTO_TARJETA = 480

const TIPOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence'
])
const EXTENSIONES = /\.(jpe?g|png|webp|heic|heif|hif)$/i

type ImagesBinding = {
  info: (input: ReadableStream | ArrayBuffer | Uint8Array) => Promise<{ width: number; height: number }>
  input: (input: ReadableStream | ArrayBuffer | Uint8Array) => {
    transform: (options: { width?: number; height?: number; fit?: string; gravity?: string }) => {
      output: (options: { format: string; quality?: number }) => Promise<{ response: () => Response }>
    }
    output: (options: { format: string; quality?: number }) => Promise<{ response: () => Response }>
  }
}

function bytesDe(data: Buffer | Uint8Array) {
  return data instanceof Uint8Array ? data : new Uint8Array(data)
}

function esHeic(data: Uint8Array) {
  if (data.length < 12) return false
  const tipo = Buffer.from(data.subarray(4, 8)).toString('ascii')
  if (tipo !== 'ftyp') return false
  const marca = Buffer.from(data.subarray(8, 12)).toString('ascii')
  return ['heic', 'heif', 'mif1', 'msf1', 'heix', 'hevc', 'hevx'].includes(marca)
}

async function jpegDesdeHeic(data: Uint8Array) {
  if (process.platform !== 'darwin') {
    throw createError({ statusCode: 400, statusMessage: 'No se pudo convertir la foto HEIC' })
  }
  const dir = await mkdtemp(join(tmpdir(), 'voleicito-heic-'))
  const entrada = join(dir, 'foto.heic')
  const salida = join(dir, 'foto.jpg')
  try {
    await writeFile(entrada, data)
    await execFileAsync('/usr/bin/sips', ['-s', 'format', 'jpeg', entrada, '--out', salida])
    return new Uint8Array(await readFile(salida))
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'No se pudo convertir la foto HEIC' })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export function validarFoto(upload: { filename?: string; data: Buffer; type?: string }) {
  if (!upload.filename || upload.data.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'La foto es obligatoria' })
  }
  if (upload.data.length > FOTO_MAX_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'La foto supera 7 MB' })
  }
  const tipo = (upload.type || '').toLowerCase()
  const tipoGenerico = !tipo || tipo === 'application/octet-stream'
  if (tipoGenerico ? !EXTENSIONES.test(upload.filename) : !TIPOS.has(tipo)) {
    throw createError({ statusCode: 400, statusMessage: 'La foto debe ser JPG, PNG, WebP, HEIC o HEIF' })
  }
}

function bindingImagenes(event: H3Event) {
  const env = event.context.cloudflare?.env as { IMAGES?: ImagesBinding } | undefined
  return env?.IMAGES
}

async function webpConImages(images: ImagesBinding, data: Uint8Array, ancho: number, alto: number, calidad = 80) {
  const resultado = await images
    .input(data)
    .transform({ width: ancho, height: alto, fit: 'cover', gravity: 'center' })
    .output({ format: 'image/webp', quality: calidad })
  const respuesta = resultado.response()
  return new Uint8Array(await respuesta.arrayBuffer())
}

async function webpLocal(data: Uint8Array, ancho: number, alto: number, calidad = 80) {
  const cargar = new Function('return import("sharp")') as () => Promise<typeof import('sharp')>
  const sharp = (await cargar()).default
  return new Uint8Array(
    await sharp(data, { failOn: 'none' })
      .rotate()
      .resize({
        width: ancho,
        height: alto,
        fit: 'cover',
        position: 'centre'
      })
      .webp({ quality: calidad })
      .toBuffer()
  )
}

export async function convertirFoto(event: H3Event, data: Buffer | Uint8Array, uso: 'cancha' | 'checkin' = 'cancha') {
  const ficha: [number, number] = uso === 'checkin' ? [1280, 960] : [ANCHO_FICHA, ALTO_FICHA]
  const tarjeta: [number, number] = uso === 'checkin' ? [160, 120] : [ANCHO_TARJETA, ALTO_TARJETA]
  const bytes = bytesDe(data)
  const images = bindingImagenes(event)
  if (images) {
    return {
      ficha: await webpConImages(images, bytes, ...ficha),
      tarjeta: await webpConImages(images, bytes, ...tarjeta, 75)
    }
  }
  if (process.versions?.node) {
    const fuente = esHeic(bytes) ? await jpegDesdeHeic(bytes) : bytes
    return {
      ficha: await webpLocal(fuente, ...ficha),
      tarjeta: await webpLocal(fuente, ...tarjeta, 75)
    }
  }
  throw createError({
    statusCode: 503,
    statusMessage: 'Falta el binding de Images para convertir la foto'
  })
}
