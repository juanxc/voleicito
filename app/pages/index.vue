<template>
  <div class="page home-page">
    <section class="hero">
      <p class="eyebrow">Canchas y pichangas</p>
      <h1>Encuentra donde jugar voley</h1>
      <p class="lead">Busca por distrito, día, hora, nivel o superficie. Abre una cancha para ver cómo llegar.</p>
    </section>

    <section class="filters" aria-label="Filtros de búsqueda">
      <label>
        Buscar
        <input v-model="busqueda" type="search" placeholder="Nombre, dirección o distrito" />
      </label>
      <label>
        Día
        <select v-model="dia">
          <option value="">Todos</option>
          <option v-for="item in DIAS" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
      <label>
        Hora
        <input v-model="hora" type="time" />
      </label>
      <label>
        Nivel
        <select v-model="nivel">
          <option value="">Todos</option>
          <option v-for="item in NIVELES" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
      <label>
        Superficie
        <select v-model="superficie">
          <option value="">Todas</option>
          <option value="losa">Losa</option>
          <option value="playa">Playa</option>
          <option value="indoor">Indoor</option>
        </select>
      </label>
    </section>

    <p class="cerca-row">
      <button type="button" class="cerca-btn" @click="buscarCerca">
        <span aria-hidden="true">📍</span>
        Ordenar cerca de mí
      </button>
    </p>
    <p v-if="ubicacionMensaje" class="status-line">{{ ubicacionMensaje }}</p>
    <p v-if="error" class="banner banner-error">No se pudo cargar la lista de canchas. Intenta de nuevo en un momento.</p>
    <p v-else-if="!pending && lugares.length === 0" class="banner">Todavía no hay canchas registradas.</p>
    <p v-else-if="!pending && filtrados.length === 0" class="banner">Ninguna cancha coincide con esos filtros.</p>

    <ClientOnly>
      <MapaLugares
        v-if="!error && lugares.length > 0"
        :lugares="filtrados"
        :user-lat="userLat"
        :user-lng="userLng"
      />
    </ClientOnly>

    <section class="venue-list">
      <Lugar v-for="lugar in filtrados" :key="lugar.id" :lugar="lugar" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { DIAS, NIVELES, type Lugar as LugarTipo } from '../../shared/lugar'

const { data, error, pending } = await useFetch<LugarTipo[]>('/api', {
  default: () => []
})

const lugares = computed(() => data.value || [])
const busqueda = ref('')
const dia = ref('')
const hora = ref('')
const nivel = ref('')
const superficie = ref('')
const userLat = ref<number | null>(null)
const userLng = ref<number | null>(null)
const ubicacionMensaje = ref('')

function minutos(value: string) {
  const [h, m] = value.split(':').map(Number)
  return h * 60 + m
}

function distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (n: number) => (n * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const filtrados = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  const lista = lugares.value.filter((lugar) => {
    const hayTexto =
      !texto ||
      `${lugar.nombre} ${lugar.direccion} ${lugar.distrito}`.toLowerCase().includes(texto)
    const hayDia = !dia.value || lugar.dias.includes(dia.value as LugarTipo['dias'][number])
    const hayHora =
      !hora.value ||
      (minutos(lugar.horaDesde) <= minutos(hora.value) && minutos(hora.value) <= minutos(lugar.horaHasta))
    const hayNivel = !nivel.value || lugar.nivel === nivel.value
    const haySuperficie = !superficie.value || lugar.superficie === superficie.value
    return hayTexto && hayDia && hayHora && hayNivel && haySuperficie
  })

  if (userLat.value == null || userLng.value == null) {
    return lista
  }

  return [...lista].sort((a, b) => {
    const da = a.lat != null && a.lng != null ? distanciaKm(userLat.value!, userLng.value!, a.lat, a.lng) : Number.POSITIVE_INFINITY
    const db = b.lat != null && b.lng != null ? distanciaKm(userLat.value!, userLng.value!, b.lat, b.lng) : Number.POSITIVE_INFINITY
    return da - db
  })
})

function buscarCerca() {
  if (!navigator.geolocation) {
    ubicacionMensaje.value = 'Este navegador no permite usar tu ubicación.'
    return
  }
  ubicacionMensaje.value = 'Buscando tu ubicación…'
  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLat.value = position.coords.latitude
      userLng.value = position.coords.longitude
      ubicacionMensaje.value = 'Ordenamos las canchas según tu ubicación.'
    },
    () => {
      ubicacionMensaje.value = 'No pudimos leer tu ubicación. Revisa el permiso del navegador.'
    }
  )
}
</script>
