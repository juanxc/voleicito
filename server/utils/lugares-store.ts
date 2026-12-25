import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { mapsUrlDesdeCoordenadas, type Lugar } from '../../shared/lugar'

const dataFile = join(process.cwd(), '.data', 'lugares.json')

const seed: Lugar[] = [
  {
    id: 'los-pinos',
    nombre: 'Los Pinos',
    direccion: 'Av. Principal',
    distrito: 'San Miguel',
    dias: ['Martes', 'Jueves', 'Domingo'],
    horaDesde: '18:00',
    horaHasta: '21:00',
    nivel: 'Barrio',
    superficie: 'losa',
    foto: '/canchas/lospinos.jpg',
    organiza: 'Vecinos de Los Pinos',
    tiktok: '',
    mapsUrl: mapsUrlDesdeCoordenadas(-12.077, -77.091),
    lat: -12.077,
    lng: -77.091,
    reportes: []
  },
  {
    id: 'cancha-municipal',
    nombre: 'Cancha Municipal',
    direccion: 'Jr. Los Deportes',
    distrito: 'Lince',
    dias: ['Lunes', 'Miércoles', 'Viernes'],
    horaDesde: '19:00',
    horaHasta: '22:00',
    nivel: 'Intermedio',
    superficie: 'indoor',
    foto: '/canchas/indoor.svg',
    organiza: '',
    tiktok: '',
    mapsUrl: mapsUrlDesdeCoordenadas(-12.086, -77.036),
    lat: -12.086,
    lng: -77.036,
    reportes: []
  }
]

let writeQueue = Promise.resolve()

async function ensureStore() {
  await mkdir(dirname(dataFile), { recursive: true })
  try {
    await readFile(dataFile, 'utf8')
  } catch {
    await writeFile(dataFile, JSON.stringify(seed, null, 2))
  }
}

export async function readLugares(): Promise<Lugar[]> {
  await ensureStore()
  const raw = await readFile(dataFile, 'utf8')
  return (JSON.parse(raw) as Lugar[]).map((lugar) => ({
    ...lugar,
    tiktok: lugar.tiktok || '',
    mapsUrl:
      lugar.mapsUrl ||
      (lugar.lat != null && lugar.lng != null ? mapsUrlDesdeCoordenadas(lugar.lat, lugar.lng) : '')
  }))
}

export async function writeLugares(lugares: Lugar[]) {
  writeQueue = writeQueue.then(async () => {
    await mkdir(dirname(dataFile), { recursive: true })
    await writeFile(dataFile, JSON.stringify(lugares, null, 2))
  })
  await writeQueue
}

export async function findLugar(id: string) {
  const lugares = await readLugares()
  return lugares.find((lugar) => lugar.id === id) || null
}
