import {
  DIAS,
  NIVELES,
  SUPERFICIES,
  coordenadasValidas,
  esUrlGoogleMaps,
  normalizarTikTok,
  type Dia,
  type Nivel,
  type Superficie
} from '../../shared/lugar'
import { validarFoto } from './imagen'

export type FormPart = { name?: string; data: Buffer; filename?: string; type?: string }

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
  lat: number | null
  lng: number | null
  turnstile: string
  foto: FormPart | null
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

function asCoord(parts: FormPart[], name: string) {
  const raw = asString(field(parts, name))
  if (!raw) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

export function leerFoto(parts: FormPart[] | undefined, obligatoria: boolean) {
  const upload = parts ? filePart(parts, 'foto') : undefined
  if (upload?.filename && upload.data.length > 0) {
    validarFoto(upload)
    return upload
  }
  if (obligatoria) {
    throw createError({ statusCode: 400, statusMessage: 'La foto es obligatoria' })
  }
  return null
}

export async function leerFormularioLugar(
  parts: FormPart[] | undefined,
  opciones: { fotoObligatoria: boolean }
): Promise<DatosLugarFormulario> {
  if (!parts) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan los datos de la cancha' })
  }

  const nombre = asString(field(parts, 'nombre')).replace(/\s+/g, ' ')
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

  const lat = asCoord(parts, 'lat')
  const lng = asCoord(parts, 'lng')
  if ((lat == null) !== (lng == null) || (lat != null && lng != null && !coordenadasValidas(lat, lng))) {
    throw createError({ statusCode: 400, statusMessage: 'La ubicación del pin no es válida' })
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
    lat,
    lng,
    turnstile: asString(field(parts, 'cf-turnstile-response')) || asString(field(parts, 'turnstile')),
    foto: leerFoto(parts, opciones.fotoObligatoria)
  }
}
