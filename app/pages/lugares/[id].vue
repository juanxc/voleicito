<template>
  <div class="page detail-page">
    <p v-if="error" class="banner banner-error">No encontramos esa cancha o la API no respondió.</p>
    <article v-else-if="lugar" class="detail-card">
      <div class="detail-photo-wrap">
        <div ref="marco" class="detail-frame" :aria-busy="!listas.has(fotoActual) && !fallidas.has(fotoActual)">
          <template v-for="(foto, i) in fotos" :key="foto.id">
            <img
              v-if="i === indiceFoto || precargar || listas.has(foto.ficha)"
              v-show="i === indiceFoto"
              :src="foto.ficha"
              :alt="lugar.nombre"
              class="detail-photo"
              :fetchpriority="i === indiceFoto ? 'high' : 'low'"
              decoding="async" width="1600" height="1200"
              @load="cargada(foto.ficha)"
              @error="fallidas.add(foto.ficha)"
            />
          </template>
          <span v-if="fallidas.has(fotoActual)" class="foto-aviso" role="status">No se pudo cargar la foto.</span>
          <span v-else-if="fotoActual && !listas.has(fotoActual)" class="foto-aviso" role="status">Cargando foto…</span>
        </div>
        <div v-if="fotos.length > 1" class="photo-carousel">
          <button type="button" class="btn btn-secondary" @click="moverFoto(-1)">Anterior</button>
          <span>{{ indiceFoto + 1 }} de {{ fotos.length }}</span>
          <button type="button" class="btn btn-secondary" @click="moverFoto(1)">Siguiente</button>
        </div>
      </div>
      <div class="detail-body">
        <p class="eyebrow">{{ lugar.distrito }} · {{ superficieLabel }}</p>
        <h1>{{ lugar.nombre }}</h1>
        <template v-if="lugarPublico(lugar)">
          <div class="actividad-ficha">
            <EstadoCancha :lugar="lugar" :semana="semana" :activo="activo" />
            <FotoCheckin v-if="activo?.fotoId" :key="activo.fotoId" :foto-id="activo.fotoId" :nombre="lugar.nombre" />
          </div>
          <p v-if="errorActividad" class="status-line">No se pudieron consultar los check-ins.</p>
          <NuevoCheckin v-else-if="!activo" :key="lugar.id" :lugar="lugar" />
        </template>
        <dl class="detail-list">
          <div>
            <dt>Dirección</dt>
            <dd>{{ lugar.direccion }}</dd>
          </div>
          <div>
            <dt>Horario</dt>
            <dd>{{ horarioTexto(lugar) }}</dd>
          </div>
          <div>
            <dt>Nivel</dt>
            <dd>{{ lugar.nivel }}</dd>
          </div>
          <div>
            <dt>Superficie</dt>
            <dd>{{ superficieLabel }}</dd>
          </div>
          <div v-if="lugar.organiza">
            <dt>Organiza</dt>
            <dd>{{ lugar.organiza }}</dd>
          </div>
          <div v-if="tiktokUrl">
            <dt>TikTok</dt>
            <dd>
              <a :href="tiktokUrl" target="_blank" rel="noreferrer">@{{ lugar.tiktok }}</a>
            </dd>
          </div>
        </dl>
        <div v-if="tiktokUrl" class="detail-actions">
          <a class="btn btn-secondary" :href="tiktokUrl" target="_blank" rel="noreferrer">Ver cuenta en TikTok</a>
        </div>
      </div>
    </article>

    <section v-if="lugar" class="ubicacion-panel">
      <div class="ubicacion-cabecera">
        <h2><MapPin :size="20" aria-hidden="true" /> Ubicación</h2>
        <a class="btn" :href="enlaceComoLlegar(lugar)" target="_blank" rel="noreferrer">
          <Navigation :size="16" aria-hidden="true" />
          Cómo llegar
        </a>
      </div>
      <p class="ubicacion-direccion">{{ lugar.direccion }} · {{ lugar.distrito }}</p>
      <ClientOnly v-if="lugar.lat != null && lugar.lng != null">
        <MapaLugares :lugares="[lugar]" :semana="semana" :activos="activos" etiqueta="Mapa de la cancha" :zoom="16" />
      </ClientOnly>
    </section>

    <section v-if="lugar && lugarPublico(lugar)" class="report-panel">
      <button
        type="button"
        class="report-bar"
        :aria-expanded="reporteAbierto"
        @click="reporteAbierto = !reporteAbierto"
      >
        Reportar algo de la cancha
        <span class="report-arrow" aria-hidden="true">▾</span>
      </button>
      <div v-if="reporteAbierto" class="report-box">
      <form @submit.prevent="enviarReporte">
        <label class="form-field">
          Motivo
          <CampoSelect
            v-model="motivo"
            :opciones="[
              { value: 'datos-viejos', label: 'Los datos están viejos' },
              { value: 'datos-incorrectos', label: 'La dirección u horario no coinciden' },
              { value: 'cerrado', label: 'La cancha está cerrada' }
            ]"
          />
        </label>
        <label class="form-field">
          Detalle
          <textarea v-model="detalle" rows="3" placeholder="Cuéntanos qué cambió"></textarea>
        </label>
        <p v-if="reporteMensaje" class="banner" :class="{ 'banner-error': reporteError }">{{ reporteMensaje }}</p>
        <button type="submit" class="btn btn-secondary">Enviar reporte</button>
      </form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { MapPin, Navigation } from 'lucide-vue-next'
import { enlaceComoLlegar, enlaceTikTok, fotoFicha, fotosDe, horarioTexto, lugarPublico, type Lugar } from '../../../shared/lugar'

const { semana, activos, errorActividad } = useActividad()
const route = useRoute()
const { data: lugar, error } = await useFetch<Lugar>(() => `/api/lugares/${route.params.id}`)

const activo = computed(() => lugar.value ? activos.value.get(lugar.value.id) : undefined)
const marco = ref<HTMLElement>()
const listas = reactive(new Set<string>())
const fallidas = reactive(new Set<string>())
const precargar = ref(false)

function cargada(url: string) {
  listas.add(url)
  const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!conexion?.saveData) precargar.value = true
}

const superficieLabel = computed(() => {
  if (!lugar.value) return ''
  if (lugar.value.superficie === 'losa') return 'Losa'
  if (lugar.value.superficie === 'playa') return 'Playa'
  return 'Indoor'
})

const tiktokUrl = computed(() => enlaceTikTok(lugar.value?.tiktok || ''))
const fotos = computed(() => (lugar.value ? fotosDe(lugar.value) : []))
const indiceFoto = ref(0)
const fotoActual = computed(() => (lugar.value ? fotoFicha(lugar.value, indiceFoto.value) : ''))

// La primera foto puede haber terminado de cargar antes de hidratar la página.
onMounted(() => {
  const img = marco.value?.querySelector('img')
  if (!img?.complete) return
  if (img.naturalWidth) cargada(fotoActual.value)
  else fallidas.add(fotoActual.value)
})

const reporteAbierto = ref(false)
const motivo = ref('datos-viejos')
const detalle = ref('')
const reporteMensaje = ref('')
const reporteError = ref(false)

watch(() => lugar.value?.id, () => {
  indiceFoto.value = 0
  precargar.value = false
  listas.clear()
  fallidas.clear()
})

function moverFoto(paso: number) {
  if (fotos.value.length < 2) return
  indiceFoto.value = (indiceFoto.value + paso + fotos.value.length) % fotos.value.length
}

async function enviarReporte() {
  reporteMensaje.value = ''
  reporteError.value = false
  try {
    await $fetch(`/api/lugares/${route.params.id}/reportes`, {
      method: 'POST',
      body: { motivo: motivo.value, detalle: detalle.value }
    })
    detalle.value = ''
    reporteMensaje.value = 'Gracias. Guardamos el reporte de esta cancha.'
  } catch {
    reporteError.value = true
    reporteMensaje.value = 'No se pudo enviar el reporte.'
  }
}
</script>
