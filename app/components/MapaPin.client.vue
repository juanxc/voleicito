<template>
  <div class="map-wrap pin-map-wrap" :data-lat="lat ?? ''" :data-lng="lng ?? ''">
    <p v-if="estado !== 'listo'" class="map-status">
      {{ estado === 'error' ? 'No se pudo mostrar el mapa.' : 'Cargando mapa…' }}
    </p>
    <div ref="mapEl" class="venue-map pin-map" role="application" aria-label="Mapa para ubicar el pin"></div>
    <p class="file-hint">Arrastra el pin para ajustar la ubicación antes de guardar.</p>
  </div>
</template>

<script setup lang="ts">
import type { Map as LeafletMap, Marker } from 'leaflet'

const props = defineProps<{
  lat: number | null
  lng: number | null
}>()

const emit = defineEmits<{
  'update:lat': [value: number]
  'update:lng': [value: number]
}>()

const mapEl = ref<HTMLElement | null>(null)
const estado = ref<'cargando' | 'listo' | 'error'>('cargando')
let map: LeafletMap | null = null
let marker: Marker | null = null

async function renderMap() {
  if (!mapEl.value) return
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

    if (props.lat != null && props.lng != null) {
      if (!marker) {
        marker = L.marker([props.lat, props.lng], {
          draggable: true,
          icon: L.divIcon({
            className: 'pin-mapa',
            iconSize: [18, 18],
            iconAnchor: [9, 9]
          })
        }).addTo(map)
        marker.on('dragend', () => {
          const point = marker?.getLatLng()
          if (!point) return
          emit('update:lat', point.lat)
          emit('update:lng', point.lng)
        })
      } else {
        marker.setLatLng([props.lat, props.lng])
      }
      map.setView([props.lat, props.lng], 16)
    } else if (marker) {
      marker.remove()
      marker = null
    }

    estado.value = 'listo'
    await nextTick()
    map.invalidateSize()
  } catch {
    estado.value = 'error'
  }
}

watch(mapEl, (el) => {
  if (el) void renderMap()
})
onMounted(() => {
  void nextTick(() => renderMap())
})
watch(() => [props.lat, props.lng], () => {
  void renderMap()
})
onBeforeUnmount(() => {
  map?.remove()
  map = null
  marker = null
})
</script>
