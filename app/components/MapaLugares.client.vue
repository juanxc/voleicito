<template>
  <div class="map-wrap">
    <p v-if="estado !== 'listo'" class="map-status">
      {{ estado === 'error' ? 'No se pudo mostrar el mapa.' : 'Cargando mapa…' }}
    </p>
    <div
      ref="mapEl"
      class="venue-map"
      role="region"
      :aria-label="etiqueta"
      @pointerdown.capture="ajustarArrastre"
      @touchstart.capture.passive="iniciarToque"
      @touchmove.passive="mostrarAyuda"
    ></div>
    <p v-if="ayudaVisible" class="ayuda-mapa">Usa dos dedos para mover el mapa</p>
  </div>
</template>

<script setup lang="ts">
import { estadoCancha, type CheckinPublico } from '../../shared/checkin'
import { lugarPublico, type Lugar } from '../../shared/lugar'
import type { Map as LeafletMap, CircleMarker } from 'leaflet'

const props = withDefaults(defineProps<{
  lugares: Lugar[]
  activos: Map<string, CheckinPublico>
  semana: number
  userLat?: number | null
  userLng?: number | null
  etiqueta?: string
  zoom?: number
}>(), { etiqueta: 'Mapa de canchas', zoom: 14 })

const mapEl = ref<HTMLElement | null>(null)
const estado = ref<'cargando' | 'listo' | 'error'>('cargando')
let map: LeafletMap | null = null
const ayudaVisible = ref(false)
let inicio: Touch | undefined
let temporizador: ReturnType<typeof setTimeout> | undefined

// Leaflet mueve y amplía el mapa con dos dedos mediante touchZoom.
// Reservamos el arrastre convencional para el ratón, incluso en equipos híbridos.
function ajustarArrastre(event: PointerEvent) {
  if (event.pointerType === 'mouse') map?.dragging.enable()
  else map?.dragging.disable()
}

function iniciarToque(event: TouchEvent) {
  map?.dragging.disable()
  inicio = event.touches.length === 1 ? event.touches[0] : undefined
  clearTimeout(temporizador)
  ayudaVisible.value = false
}

function mostrarAyuda(event: TouchEvent) {
  const toque = event.touches[0]
  if (!inicio || !toque || event.touches.length !== 1 || estado.value !== 'listo') return
  if (Math.hypot(toque.clientX - inicio.clientX, toque.clientY - inicio.clientY) < 10) return
  inicio = undefined
  ayudaVisible.value = true
  temporizador = setTimeout(() => { ayudaVisible.value = false }, 1500)
}

let markers: CircleMarker[] = []
const canchas = new Map<CircleMarker, Lugar>()
function actualizarEstados() {
  for (const [marker, lugar] of canchas) {
    const estado = lugarPublico(lugar)
      ? estadoCancha(lugar, props.semana, props.activos.get(lugar.id))
      : { tipo: 'fuera', texto: 'Sin publicar', detalle: '' }
    const color = { jugando: '#8e3a6b', horario: '#4a2744', pronto: '#b45309', hoy: '#205392', fuera: '#665d68' }[estado.tipo]
    marker.setStyle({ color, fillColor: color })
    const popup = document.createElement('div')
    const nombre = document.createElement('strong')
    nombre.textContent = lugar.nombre
    popup.append(nombre, document.createElement('br'), lugar.direccion, document.createElement('br'),
      [estado.texto, estado.detalle].filter(Boolean).join(' · '))
    if (marker.getPopup()) marker.setPopupContent(popup)
    else marker.bindPopup(popup)
  }
}
watch(() => [props.activos, props.semana], actualizarEstados)
let rendering = false
let pending = false

async function renderMap() {
  if (!mapEl.value) return
  if (rendering) {
    pending = true
    return
  }
  rendering = true
  try {
    const leaflet = await import('leaflet')
    const L = leaflet.default ?? leaflet
    if (!mapEl.value) return
    if (!map) {
      map = L.map(mapEl.value, {
        scrollWheelZoom: false,
        dragging: !window.matchMedia('(pointer: coarse)').matches,
        touchZoom: true
      }).setView([-12.08, -77.05], 12)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map)
    }

    markers.forEach((marker) => marker.remove())
    markers = []
    canchas.clear()

    const points: Array<[number, number]> = []
    for (const lugar of props.lugares) {
      if (lugar.lat == null || lugar.lng == null) continue
      const marker = L.circleMarker([lugar.lat, lugar.lng], {
        radius: 9,
        color: '#8e3a6b',
        fillColor: '#8e3a6b',
        fillOpacity: 0.85
      }).addTo(map)
      canchas.set(marker, lugar)
      markers.push(marker)
      points.push([lugar.lat, lugar.lng])
    }

    actualizarEstados()
    if (props.userLat != null && props.userLng != null) {
      const me = L.circleMarker([props.userLat, props.userLng], {
        radius: 8,
        color: '#c45c26',
        fillColor: '#c45c26',
        fillOpacity: 0.9
      }).addTo(map)
      me.bindPopup('Estás aquí')
      markers.push(me)
      points.push([props.userLat, props.userLng])
    }

    if (points.length === 1 && points[0]) {
      map.setView(points[0], props.zoom)
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [28, 28] })
    }

    estado.value = 'listo'
    await nextTick()
    map.invalidateSize()
  } catch {
    estado.value = 'error'
  } finally {
    rendering = false
    if (pending) {
      pending = false
      void renderMap()
    }
  }
}

watch(mapEl, (el) => {
  if (el) void renderMap()
})
onMounted(() => {
  void nextTick(() => renderMap())
})
watch(() => [props.lugares, props.userLat, props.userLng], () => {
  void renderMap()
}, { deep: true })
onBeforeUnmount(() => {
  clearTimeout(temporizador)
  map?.remove()
  map = null
})
</script>

<style scoped>
/* El navegador decide si permite desplazar la página antes del primer toque. */
.map-wrap .venue-map.leaflet-container {
  touch-action: pan-x pan-y;
}

.ayuda-mapa {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: max-content;
  max-width: calc(100% - 2rem);
  margin: 0;
  padding: .65rem 1rem;
  border-radius: 1rem;
  background: rgb(74 39 68 / 88%);
  color: white;
  font-size: .9rem;
  font-weight: 600;
  text-align: center;
  pointer-events: none;
}
</style>
