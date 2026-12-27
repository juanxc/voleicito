<template>
  <div class="page home-page">
    <section class="hero">
      <p class="eyebrow">Canchas y pichangas</p>
      <h1>Encuentra donde jugar voley</h1>
      <p class="lead">Busca por distrito, día, hora, nivel o superficie. Abre una cancha para ver cómo llegar.</p>
    </section>

    <div class="filter-toolbar">
      <button type="button" class="btn btn-secondary filter-toggle"
      :aria-expanded="filtrosAbiertos"
      aria-controls="filtros-busqueda"
      @click="filtrosAbiertos = !filtrosAbiertos">
        <SlidersHorizontal :size="18" />
        Filtros
        <span v-if="cantidadFiltros">({{ cantidadFiltros }})</span>
        <ChevronDown :size="16" :class="{ 'icon-rotated': filtrosAbiertos }"/>
      </button>
    </div>

    <form id="filtros-busqueda" class="filters"
    :class="{ 'filters-open': filtrosAbiertos }"
    aria-label="Filtros de búsqueda" @submit.prevent="aplicarFiltros">
      <div class="filters-campos">
        <label>
          Nombre
          <input v-model="borrador.busqueda" type="search" placeholder="Nombre, dirección o distrito" />
        </label>
        <label>
          Día
          <CampoSelect v-model="borrador.dia" :opciones="opcionesDia" />
        </label>
        <label>
          Hora
          <CampoSelect v-model="borrador.hora" :opciones="opcionesHoraFiltro" valor-inicial="17:00" centrar-al-abrir />
        </label>
        <label>
          Nivel
          <CampoSelect v-model="borrador.nivel" :opciones="opcionesNivel" />
        </label>
        <label>
          Superficie
          <CampoSelect v-model="borrador.superficie" :opciones="opcionesSuperficie" />
        </label>
      </div>
      <div class="filter-actions">
        <button type="submit" class="btn">Buscar</button>
        <button type="button" class="btn btn-secondary" @click="limpiarFiltros">Limpiar</button>
      </div>
    </form>

    <p v-if="error" class="banner banner-error">No se pudo cargar la lista de canchas. Intenta de nuevo en un momento.</p>
    <p v-else-if="!pending && lugares.length === 0" class="banner">Todavía no hay canchas registradas.</p>
    <ClientOnly>
      <MapaLugares
        v-if="!error && filtrados.length > 0"
        :lugares="filtrados" :activos="activos" :semana="semana"
        :user-lat="userLat"
        :user-lng="userLng"
      />
    </ClientOnly>

    <div v-if="!error && lugares.length > 0" class="orden-row">
      <span class="orden-total">{{ filtrados.length }} {{ filtrados.length === 1 ? 'cancha' : 'canchas' }}</span>
      <span class="orden-control">
        <button
          type="button"
          class="orden-opcion"
          :class="{ 'orden-opcion-activa': soloJugando }"
          :aria-pressed="soloJugando"
          @click="soloJugando = !soloJugando"
        >
          <Radio :size="16" aria-hidden="true" />
          Jugando ahora
        </button>
        <button
          type="button"
          class="orden-opcion"
          :class="{ 'orden-opcion-activa': ordenCercania }"
          :aria-pressed="ordenCercania"
          @click="buscarCerca"
        >
          <LocateFixed :size="16" aria-hidden="true" />
          Cerca de mí
        </button>
      </span>
    </div>
    <div v-if="!error && !pending && lugares.length" role="status">
      <p v-if="errorActividad" class="banner banner-error">
        {{ soloJugando ? 'No se pudo verificar qué canchas están jugando ahora.' : 'No se pudieron verificar los check-ins. Se muestran los horarios habituales.' }}
      </p>
      <p v-if="soloJugando && cargandoActividad && !errorActividad && !filtrados.length" class="banner">
        Consultando check-ins…
      </p>
      <p v-else-if="!filtrados.length && !(soloJugando && errorActividad)" class="banner">
        {{ mensajeSinResultados }}
      </p>
    </div>
    <p v-if="ubicacionMensaje" class="status-line">{{ ubicacionMensaje }}</p>

    <section class="venue-list">
      <Lugar v-for="(lugar, indice) in filtrados" :prioritaria="indice === 0" :activo="activos.get(lugar.id)" :semana="semana" :key="lugar.id" :lugar="lugar" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { LocateFixed, SlidersHorizontal, ChevronDown, Radio } from 'lucide-vue-next'
import { DIAS, NIVELES, OPCIONES_SUPERFICIE, opcionesHora, type Lugar as LugarTipo } from '../../shared/lugar'

const opcionesDia = [{ value: '', label: 'Todos' }, ...DIAS.map((dia) => ({ value: dia, label: dia }))]
const opcionesHoraFiltro = [{ value: '', label: 'Cualquiera' }, ...opcionesHora()]
const opcionesNivel = [{ value: '', label: 'Todos' }, ...NIVELES.map((nivel) => ({ value: nivel, label: nivel }))]
const opcionesSuperficie = [{ value: '', label: 'Todas' }, ...OPCIONES_SUPERFICIE]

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

const { semana, activos, errorActividad, cargandoActividad } = useActividad()
const lugares = computed(() => data.value || [])
const borrador = reactive(filtrosVacios())
const aplicados = reactive(filtrosVacios())
const filtrosAbiertos = ref(false)
const soloJugando = ref(false)
const cantidadFiltros = computed(() => {
  return Object.values(aplicados).filter((valor) => valor.trim() !== '').length
})
const mensajeSinResultados = computed(() => {
  if (!soloJugando.value) return 'Ninguna cancha coincide con esos filtros.'
  return cantidadFiltros.value
    ? 'Ninguna cancha jugando ahora coincide con esos filtros.'
    : 'No hay canchas jugando ahora.'
})
const userLat = ref<number | null>(null)
const userLng = ref<number | null>(null)
const ubicacionMensaje = ref('')
const ordenCercania = computed(() => userLat.value != null && userLng.value != null)

function minutos(value: string) {
  const [h, m] = value.split(':').map(Number)
  if (h === undefined || m === undefined) return NaN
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

  filtrosAbiertos.value = false
}

function limpiarFiltros() {
  Object.assign(borrador, filtrosVacios())
  Object.assign(aplicados, filtrosVacios())

  filtrosAbiertos.value = false
  soloJugando.value = false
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
    const hayJuego = !soloJugando.value || activos.value.has(lugar.id)
    return hayTexto && hayDia && hayHora && hayNivel && haySuperficie && hayJuego
  })

  if (userLat.value == null || userLng.value == null) {
    return [...lista].sort((a, b) => (b.creadoEn || '').localeCompare(a.creadoEn || ''))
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
