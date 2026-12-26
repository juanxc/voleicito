import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { AwsClient } from 'aws4fetch'
import { configServidor, fotosRemotasListas as fotosRemotasConfiguradas } from './config'

function rutaLocal(clave: string) {
  return join(process.cwd(), '.data', 'fotos', clave)
}

function clienteFotos() {
  const config = configServidor()
  return new AwsClient({
    accessKeyId: config.photosAccessKeyId,
    secretAccessKey: config.photosSecretAccessKey,
    service: 's3',
    region: config.photosRegion
  })
}

function urlObjeto(clave: string) {
  const config = configServidor()
  const base = config.photosEndpoint.replace(/\/$/, '')
  return `${base}/${config.photosBucket}/${clave}`
}

export async function guardarObjeto(clave: string, datos: Uint8Array, tipo = 'image/webp') {
  if (fotosRemotasConfiguradas()) {
    const respuesta = await clienteFotos().fetch(urlObjeto(clave), {
      method: 'PUT',
      body: new Uint8Array(datos),
      headers: { 'Content-Type': tipo }
    })
    if (!respuesta.ok) {
      throw createError({ statusCode: 502, statusMessage: 'No se pudo guardar la foto' })
    }
    return
  }
  const destino = rutaLocal(clave)
  await mkdir(dirname(destino), { recursive: true })
  await writeFile(destino, datos)
}

export async function leerObjeto(clave: string) {
  if (fotosRemotasConfiguradas()) {
    const respuesta = await clienteFotos().fetch(urlObjeto(clave), { method: 'GET' })
    if (respuesta.status === 404) return null
    if (!respuesta.ok) {
      throw createError({ statusCode: 502, statusMessage: 'No se pudo leer la foto' })
    }
    return {
      datos: new Uint8Array(await respuesta.arrayBuffer()),
      tipo: respuesta.headers.get('content-type') || 'image/webp'
    }
  }
  try {
    const datos = await readFile(rutaLocal(clave))
    return { datos: new Uint8Array(datos), tipo: 'image/webp' }
  } catch {
    return null
  }
}

export async function borrarObjeto(clave: string) {
  if (fotosRemotasConfiguradas()) {
    await clienteFotos().fetch(urlObjeto(clave), { method: 'DELETE' })
    return
  }
  try {
    const { unlink } = await import('node:fs/promises')
    await unlink(rutaLocal(clave))
  } catch {
    // La foto local puede no existir.
  }
}

export function claveFoto(lugarId: string, fotoId: string, variante: 'ficha' | 'tarjeta') {
  return `${lugarId}/${fotoId}-${variante}.webp`
}
