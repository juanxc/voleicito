<template>
  <section aria-labelledby="titulo-checkins">
    <div class="panel-cabecera">
      <h2 id="titulo-checkins">Check-ins</h2>
      <button type="button" class="actualizar" :disabled="cargando" @click="cargar">
        <RefreshCw :size="16" aria-hidden="true" /> Actualizar
      </button>
    </div>
    <div role="tablist" aria-label="Check-ins" class="report-tabs">
      <button v-for="(tab, i) in tabs" :id="'tab-' + tab.estado" :key="tab.estado" role="tab" type="button"
        class="report-tab" :class="{ 'report-tab-activa': seleccion === i }"
        :aria-selected="seleccion === i" aria-controls="lista-checkins" :tabindex="seleccion === i ? 0 : -1"
        @click="seleccion = i" @keydown.left.prevent="alternar(i)" @keydown.right.prevent="alternar(i)">
        {{ tab.nombre }} ({{ tab.lista.length }})
      </button>
    </div>
    <p v-if="error" role="alert" class="banner banner-error">{{ error }}</p>
    <div id="lista-checkins" role="tabpanel" :aria-labelledby="'tab-' + actual.estado" tabindex="0">
      <p v-if="!actual.lista.length && !error" class="vacio">{{ cargando ? 'Cargando…' : 'No hay check-ins ' + actual.nombre.toLowerCase() + '.' }}</p>
      <article v-for="item in actual.lista" :key="item.id" class="checkin">
        <div class="resumen">
          <FotoCheckin v-if="item.fotoId" :foto-id="item.fotoId" :nombre="nombres.get(item.lugarId) || 'Cancha'" />
          <div>
            <h3>{{ nombres.get(item.lugarId) || 'Cancha' }}</h3>
            <p>Hasta las {{ formatearHora(horaLima(item.hasta)) }} · {{ item.acepta ? 'Aceptan más jugadores' : 'Grupo completo' }}</p>
            <p>{{ item.nombre || item.apodo || 'Anónimo' }} · Enviado a las {{ formatearHora(horaLima(item.creado)) }}</p>
            <p v-if="item.comentario">{{ item.comentario }}</p>
          </div>
        </div>
        <div class="acciones">
          <template v-if="item.estado === 'pendiente'">
            <button class="btn" :disabled="ocupado" @click="resolver(item, 'aprobar')">Aprobar</button>
            <button class="btn btn-secondary" :disabled="ocupado" @click="resolver(item, 'rechazar')">Rechazar</button>
          </template>
          <button v-else class="btn btn-secondary" :disabled="ocupado" @click="resolver(item, 'finalizar')">Finalizar</button>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
import { formatearHora, type Lugar } from '../../shared/lugar'
import { horaLima, vence, type AccionCheckin, type Checkin } from '../../shared/checkin'

const props = defineProps<{ lugares: Lugar[] }>()
const nombres = computed(() => new Map(props.lugares.map(l => [l.id, l.nombre])))
const lista = ref<Checkin[]>([])
const seleccion = ref(0)
const error = ref('')
const cargando = ref(false)
const ocupado = ref(false)
const ahora = ref(Date.now())
const vigentes = computed(() => lista.value.filter(c => vence(c) > ahora.value))
const tabs = computed(() => [
  { nombre: 'Pendientes', estado: 'pendiente', lista: vigentes.value.filter(c => c.estado === 'pendiente') },
  { nombre: 'Activos', estado: 'activo', lista: vigentes.value.filter(c => c.estado === 'activo') }
] as const)
const actual = computed(() => seleccion.value === 0 ? tabs.value[0] : tabs.value[1])

function alternar(i: number) {
  seleccion.value = 1 - i
  document.getElementById('tab-' + actual.value.estado)?.focus()
}

let consulta = 0
async function cargar() {
  const turno = ++consulta
  cargando.value = true
  ahora.value = Date.now()
  try {
    const datos = await $fetch('/api/admin/checkins')
    if (turno === consulta) {
      lista.value = datos
      error.value = ''
    }
  } catch {
    if (turno === consulta) {
      lista.value = []
      error.value = 'No se pudieron cargar los check-ins. Verifica tu sesión.'
    }
  } finally {
    if (turno === consulta) cargando.value = false
  }
}

async function resolver(item: Checkin, accion: AccionCheckin) {
  ocupado.value = true
  try {
    await $fetch('/api/admin/checkins/' + item.id, { method: 'POST', body: { accion } })
    await cargar()
  } catch {
    await cargar()
    error.value = 'No se pudo actualizar. Comprueba si el check-in sigue vigente.'
  } finally {
    ocupado.value = false
  }
}
onMounted(cargar)
watch(() => props.lugares, cargar)
usePulso(cargar, 30_000)
</script>

<style scoped>
.checkin, .acciones, .resumen { display: flex; align-items: center; gap: .6rem; }
.resumen, .resumen > div { min-width: 0; }
.acciones button { min-height: 44px; }
.checkin h3, .checkin p { margin: 0; }
.checkin { justify-content: space-between; flex-wrap: wrap; background: white; padding: .85rem; border: 1px solid var(--line); border-radius: .85rem; margin-top: .5rem; overflow-wrap: anywhere; }
.checkin h3 { font-size: 1rem; }
.checkin p, .vacio { color: var(--muted); font-size: .9rem; }
@media (max-width: 600px) {
  .acciones { width: 100%; flex-wrap: wrap; }
  .acciones button { flex: 1; padding-inline: .5rem; }
}
</style>
