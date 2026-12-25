import type { H3Event } from 'h3'

export const FOTO_MAX_BYTES = 7_000_000
export const LADO_FICHA = 1600
export const LADO_TARJETA = 1200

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
    transform: (options: { width?: number; height?: number }) => {
      output: (options: { format: string; quality?: number }) => Promise<{ response: () => Response }>
    }
    output: (options: { format: string; quality?: number }) => Promise<{ response: () => Response }>
  }
}

function bytesDe(data: Buffer | Uint8Array) {
  return data instanceof Uint8Array ? data : new Uint8Array(data)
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

async function webpConImages(images: ImagesBinding, data: Uint8Array, ladoMaximo: number) {
  const info = await images.info(data)
  const lado = Math.max(info.width, info.height)
  const handle = images.input(data)
  const salida =
    lado > ladoMaximo
      ? info.width >= info.height
        ? handle.transform({ width: ladoMaximo })
        : handle.transform({ height: ladoMaximo })
      : handle
  const resultado = await salida.output({ format: 'image/webp', quality: 80 })
  const respuesta = resultado.response()
  return new Uint8Array(await respuesta.arrayBuffer())
}

async function webpLocal(data: Uint8Array, ladoMaximo: number) {
  const cargar = new Function('return import("sharp")') as () => Promise<typeof import('sharp')>
  const sharp = (await cargar()).default
  const imagen = sharp(data, { failOn: 'none' }).rotate()
  const meta = await imagen.metadata()
  const ancho = meta.width || 0
  const alto = meta.height || 0
  const lado = Math.max(ancho, alto)
  const redimensionada =
    lado > ladoMaximo
      ? imagen.resize({
          width: ancho >= alto ? ladoMaximo : undefined,
          height: alto > ancho ? ladoMaximo : undefined,
          fit: 'inside',
          withoutEnlargement: true
        })
      : imagen
  return new Uint8Array(await redimensionada.webp({ quality: 80 }).toBuffer())
}

export async function convertirFoto(event: H3Event, data: Buffer | Uint8Array) {
  const bytes = bytesDe(data)
  const images = bindingImagenes(event)
  if (images) {
    return {
      ficha: await webpConImages(images, bytes, LADO_FICHA),
      tarjeta: await webpConImages(images, bytes, LADO_TARJETA)
    }
  }
  if (process.versions?.node) {
    return {
      ficha: await webpLocal(bytes, LADO_FICHA),
      tarjeta: await webpLocal(bytes, LADO_TARJETA)
    }
  }
  throw createError({
    statusCode: 503,
    statusMessage: 'Falta el binding de Images para convertir la foto'
  })
}
