<template>
  <div class="page home-page">
    <section class="hero">
      <p class="eyebrow">Canchas y pichangas</p>
      <h1>Encuentra donde jugar voley</h1>
      <p class="lead">Busca por distrito, día, hora, nivel o superficie. Abre una cancha para ver cómo llegar.</p>
    </section>

    <form class="filters" aria-label="Filtros de búsqueda" @submit.prevent="aplicarFiltros">
      <div class="filters-campos">
        <label>
          Nombre
          <input v-model="borrador.busqueda" type="search" placeholder="Nombre, dirección o distrito" />
        </label>
        <label>
          Día
          <select v-model="borrador.dia">
            <option value="">Todos</option>
            <option v-for="item in DIAS" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <label>
          Hora
          <input v-model="borrador.hora" type="time" />
        </label>
        <label>
          Nivel
          <select v-model="borrador.nivel">
            <option value="">Todos</option>
            <option v-for="item in NIVELES" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <label>
          Superficie
          <select v-model="borrador.superficie">
            <option value="">Todas</option>
            <option value="losa">Losa</option>
            <option value="playa">Playa</option>
            <option value="indoor">Indoor</option>
          </select>
        </label>
      </div>
      <div class="filter-actions">
        <button type="submit" class="btn">Buscar</button>
        <button type="button" class="btn btn-secondary" @click="limpiarFiltros">Limpiar</button>
      </div>
    </form>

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

    <div v-if="!error && lugares.length > 0" class="orden-row">
      <span class="orden-total">{{ filtrados.length }} {{ filtrados.length === 1 ? 'cancha' : 'canchas' }}</span>
      <span class="orden-control">
        <span class="orden-label">Ordenar por</span>
        <button
          type="button"
          class="orden-opcion"
          :class="{ 'orden-opcion-activa': ordenCercania }"
          :aria-pressed="ordenCercania"
          @click="buscarCerca"
        >
          Cerca de mí
        </button>
      </span>
    </div>
    <p v-if="ubicacionMensaje" class="status-line">{{ ubicacionMensaje }}</p>

    <section class="venue-list">
      <Lugar v-for="lugar in filtrados" :key="lugar.id" :lugar="lugar" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { DIAS, NIVELES, type Lugar as LugarTipo } from '../../shared/lugar'

type Filtros = {
  busqueda: string
  dia: string
  hora: string
  nivel: string
  superficie: string
}

function filtrosVacios(): Filtros {
  return { busqueda: '', dia: '', hora: '', nivel: '', superficie: '' }
}

const { data, error, pending } = await useFetch<LugarTipo[]>('/api', {
  default: () => []
})

const lugares = computed(() => data.value || [])
const borrador = reactive(filtrosVacios())
const aplicados = reactive(filtrosVacios())
const userLat = ref<number | null>(null)
const userLng = ref<number | null>(null)
const ubicacionMensaje = ref('')
const ordenCercania = computed(() => userLat.value != null && userLng.value != null)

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

function aplicarFiltros() {
  aplicados.busqueda = borrador.busqueda
  aplicados.dia = borrador.dia
  aplicados.hora = borrador.hora
  aplicados.nivel = borrador.nivel
  aplicados.superficie = borrador.superficie
}

function limpiarFiltros() {
  Object.assign(borrador, filtrosVacios())
  Object.assign(aplicados, filtrosVacios())
}

const filtrados = computed(() => {
  const texto = aplicados.busqueda.trim().toLowerCase()
  const lista = lugares.value.filter((lugar) => {
    const hayTexto =
      !texto ||
      `${lugar.nombre} ${lugar.direccion} ${lugar.distrito}`.toLowerCase().includes(texto)
    const hayDia = !aplicados.dia || lugar.dias.includes(aplicados.dia as LugarTipo['dias'][number])
    const hayHora =
      !aplicados.hora ||
      (minutos(lugar.horaDesde) <= minutos(aplicados.hora) && minutos(aplicados.hora) <= minutos(lugar.horaHasta))
    const hayNivel = !aplicados.nivel || lugar.nivel === aplicados.nivel
    const haySuperficie = !aplicados.superficie || lugar.superficie === aplicados.superficie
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
