<template>
  <div class="map-wrap">
    <p v-if="estado !== 'listo'" class="map-status">
      {{ estado === 'error' ? 'No se pudo mostrar el mapa.' : 'Cargando mapa…' }}
    </p>
    <div ref="mapEl" class="venue-map" role="img" :aria-label="etiqueta"></div>
  </div>
</template>

<script setup lang="ts">
import type { Lugar } from '../../shared/lugar'
import type { Map as LeafletMap, CircleMarker } from 'leaflet'

const props = withDefaults(defineProps<{
  lugares: Lugar[]
  userLat?: number | null
  userLng?: number | null
  etiqueta?: string
  zoom?: number
}>(), { etiqueta: 'Mapa de canchas', zoom: 14 })

const mapEl = ref<HTMLElement | null>(null)
const estado = ref<'cargando' | 'listo' | 'error'>('cargando')
let map: LeafletMap | null = null
let markers: CircleMarker[] = []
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
      map = L.map(mapEl.value, { scrollWheelZoom: false }).setView([-12.08, -77.05], 12)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map)
    }

    markers.forEach((marker) => marker.remove())
    markers = []

    const points: Array<[number, number]> = []
    for (const lugar of props.lugares) {
      if (lugar.lat == null || lugar.lng == null) continue
      const marker = L.circleMarker([lugar.lat, lugar.lng], {
        radius: 9,
        color: '#8e3a6b',
        fillColor: '#8e3a6b',
        fillOpacity: 0.85
      }).addTo(map)
      marker.bindPopup(`<strong>${lugar.nombre}</strong><br>${lugar.direccion}`)
      markers.push(marker)
      points.push([lugar.lat, lugar.lng])
    }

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
  map?.remove()
  map = null
})
</script>
