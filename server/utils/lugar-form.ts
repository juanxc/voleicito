import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  DIAS,
  NIVELES,
  SUPERFICIES,
  esUrlGoogleMaps,
  normalizarTikTok,
  type Dia,
  type Nivel,
  type Superficie
} from '../../shared/lugar'

type FormPart = { name?: string; data: Buffer; filename?: string; type?: string }

export type DatosLugarFormulario = {
  nombre: string
  direccion: string
  distrito: string
  dias: Dia[]
  horaDesde: string
  horaHasta: string
  nivel: Nivel
  superficie: Superficie
  organiza: string
  tiktok: string
  mapsUrl: string
  fotoNueva: string | null
}

function field(parts: FormPart[], name: string) {
  return parts.find((part) => part.name === name && !part.filename)
}

function filePart(parts: FormPart[], name: string) {
  return parts.find((part) => part.name === name && part.filename)
}

function asString(part?: { data: Buffer }) {
  return part ? part.data.toString('utf8').trim() : ''
}

async function guardarFoto(upload: FormPart) {
  if (!upload.filename || upload.data.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'La foto es obligatoria' })
  }
  if (upload.data.length > 5_000_000) {
    throw createError({ statusCode: 400, statusMessage: 'La foto supera 5 MB' })
  }
  const allowed = ['image/jpeg', 'image/png', 'image/webp']
  if (upload.type && !allowed.includes(upload.type)) {
    throw createError({ statusCode: 400, statusMessage: 'La foto debe ser JPG, PNG o WebP' })
  }
  const extension = extname(upload.filename).toLowerCase() || '.jpg'
  const filename = `${randomUUID()}${extension}`
  const uploadsDir = join(process.cwd(), 'public', 'uploads')
  await mkdir(uploadsDir, { recursive: true })
  await writeFile(join(uploadsDir, filename), upload.data)
  return `/uploads/${filename}`
}

export async function leerFormularioLugar(
  parts: FormPart[] | undefined,
  opciones: { fotoObligatoria: boolean }
): Promise<DatosLugarFormulario> {
  if (!parts) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan los datos del lugar' })
  }

  const nombre = asString(field(parts, 'nombre'))
  const direccion = asString(field(parts, 'direccion'))
  const distrito = asString(field(parts, 'distrito'))
  const horaDesde = asString(field(parts, 'horaDesde'))
  const horaHasta = asString(field(parts, 'horaHasta'))
  const nivel = asString(field(parts, 'nivel')) as Nivel
  const superficie = asString(field(parts, 'superficie')) as Superficie
  const organiza = asString(field(parts, 'organiza'))
  const mapsUrl = asString(field(parts, 'mapsUrl'))
  const tiktokRaw = asString(field(parts, 'tiktok'))
  const tiktok = normalizarTikTok(tiktokRaw)
  if (tiktokRaw && !tiktok) {
    throw createError({ statusCode: 400, statusMessage: 'La cuenta de TikTok no es válida' })
  }
  const dias = asString(field(parts, 'dias'))
    .split(',')
    .map((dia) => dia.trim())
    .filter((dia): dia is Dia => DIAS.includes(dia as Dia))

  if (!nombre || !direccion || !distrito || !horaDesde || !horaHasta || dias.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Completa nombre, dirección, distrito, días y horario' })
  }
  if (!mapsUrl || !esUrlGoogleMaps(mapsUrl)) {
    throw createError({ statusCode: 400, statusMessage: 'Agrega un enlace válido de Google Maps' })
  }
  if (!NIVELES.includes(nivel) || !SUPERFICIES.includes(superficie)) {
    throw createError({ statusCode: 400, statusMessage: 'Nivel o superficie no válidos' })
  }

  const upload = filePart(parts, 'foto')
  let fotoNueva: string | null = null
  if (upload?.filename && upload.data.length > 0) {
    fotoNueva = await guardarFoto(upload)
  } else if (opciones.fotoObligatoria) {
    throw createError({ statusCode: 400, statusMessage: 'La foto es obligatoria' })
  }

  return {
    nombre,
    direccion,
    distrito,
    dias,
    horaDesde,
    horaHasta,
    nivel,
    superficie,
    organiza,
    tiktok,
    mapsUrl,
    fotoNueva
  }
}
