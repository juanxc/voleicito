<template>
  <div class="page">
    <header class="page-header">
      <div class="panel-cabecera titulo-admin">
        <h1>{{ sesionAbierta ? 'Panel' : 'Acceso de administrador' }}</h1>
        <button
          v-if="sesionAbierta"
          type="button"
          class="btn btn-panel btn-secondary"
          :disabled="cerrandoSesion"
          @click="cerrarSesion"
        >
          <LogOut :size="16" aria-hidden="true" />
          {{ cerrandoSesion ? 'Cerrando…' : 'Cerrar sesión' }}
        </button>
      </div>
      <p v-if="!sesionAbierta" class="lead">Ingresa tu contraseña para gestionar las canchas.</p>
    </header>

    <p v-if="!edicionAbierta" class="banner">El acceso está cerrado porque falta la contraseña de administración.</p>

    <form v-else-if="!sesionAbierta" class="register-form" @submit.prevent="entrar">
      <label class="form-field">
        Contraseña
        <input v-model="clave" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="mensaje" class="banner banner-error">{{ mensaje }}</p>
      <button type="submit" class="btn">Entrar</button>
    </form>

    <section v-else class="admin-panel">
      <PanelCheckins :lugares="lugares" />
      <p v-if="mensaje" class="banner" :class="{ 'banner-error': errorAccion }">{{ mensaje }}</p>

      <h2>Canchas pendientes</h2>
      <p v-if="!pendientes.length" class="banner">No hay canchas pendientes.</p>
      <article v-for="lugar in pendientes" :key="lugar.id" class="admin-card-wrap">
        <div class="admin-card">
          <div>
            <p class="eyebrow">En revisión</p>
            <h2>{{ lugar.nombre }}</h2>
            <p>{{ lugar.distrito }} · {{ lugar.direccion }}</p>
          </div>
          <div class="admin-actions">
            <NuxtLink class="btn btn-panel btn-secondary" :to="`/lugares/${lugar.id}`">
              <Eye :size="16" aria-hidden="true" /> <span>Ver ficha</span>
            </NuxtLink>
            <button type="button" class="btn btn-panel" @click="cambiar(lugar.id, 'aprobar')">
              <Check :size="16" aria-hidden="true" /> <span>Aprobar</span>
            </button>
            <button type="button" class="btn btn-panel btn-secondary" @click="abrirEdicion(lugar.id)">
              <Pencil :size="16" aria-hidden="true" /> <span>Editar</span>
            </button>
          </div>
        </div>
        <FormularioEdicion
          v-if="editandoId === lugar.id"
          :lugar="lugar"
          @guardado="reemplazar"
          @cerrar="editandoId = ''"
        />
      </article>

      <div class="panel-cabecera">
        <h2>Canchas</h2>
        <button type="button" class="actualizar" :disabled="actualizandoCanchas" @click="actualizarCanchas">
          <RefreshCw :size="16" aria-hidden="true" /> Actualizar
        </button>
      </div>

      <p v-if="errorCanchas" role="alert" class="banner banner-error">{{ errorCanchas }}</p>

      <div class="report-tabs" role="group" aria-label="Estado de las canchas">
        <button
          type="button"
          class="report-tab"
          :class="{ 'report-tab-activa': pestanaCanchas === 'publicadas' }"
          :aria-pressed="pestanaCanchas === 'publicadas'"
          @click="pestanaCanchas = 'publicadas'"
        >
          Publicadas ({{ publicadas.length }})
        </button>
        <button
          type="button"
          class="report-tab"
          :class="{ 'report-tab-activa': pestanaCanchas === 'inactivas' }"
          :aria-pressed="pestanaCanchas === 'inactivas'"
          @click="pestanaCanchas = 'inactivas'"
        >
          Inactivas ({{ inactivas.length }})
        </button>
      </div>
      <p v-if="!canchasVisibles.length" class="banner">
        {{ pestanaCanchas === 'publicadas' ? 'No hay canchas publicadas.' : 'No hay canchas inactivas.' }}
      </p>
      <article v-for="lugar in canchasVisibles" :key="lugar.id" class="admin-card-wrap">
        <div class="admin-card">
          <div>
            <p class="eyebrow">{{ lugar.activa ? 'Publicada' : 'Inactiva' }}</p>
            <h2>{{ lugar.nombre }}</h2>
            <p>{{ lugar.distrito }} · {{ lugar.direccion }}</p>
          </div>
          <div class="admin-actions">
            <NuxtLink class="btn btn-panel btn-secondary" :to="`/lugares/${lugar.id}`">
              <Eye :size="16" aria-hidden="true" /> <span>Ver ficha</span>
            </NuxtLink>
            <button
              v-if="lugar.activa"
              type="button"
              class="btn btn-panel btn-secondary"
              @click="cambiar(lugar.id, 'inactivar')"
            >
              <CirclePause :size="16" aria-hidden="true" /> <span>Inactivar</span>
            </button>
            <button
              v-else
              type="button"
              class="btn btn-panel"
              @click="cambiar(lugar.id, 'activar')"
            >
              <CirclePlay :size="16" aria-hidden="true" /> <span>Reactivar</span>
            </button>
            <button type="button" class="btn btn-panel btn-secondary" @click="abrirEdicion(lugar.id)">
              <Pencil :size="16" aria-hidden="true" /> <span>Editar</span>
            </button>
          </div>
        </div>
        <FormularioEdicion
          v-if="editandoId === lugar.id"
          :lugar="lugar"
          @guardado="reemplazar"
          @cerrar="editandoId = ''"
        />
      </article>

      <div class="panel-cabecera">
        <h2>Reportes</h2>
        <button type="button" class="actualizar" :disabled="actualizandoReportes" @click="actualizarReportes">
          <RefreshCw :size="16" aria-hidden="true" /> Actualizar
        </button>
      </div>
      <p v-if="errorReportes" role="alert" class="banner banner-error">{{ errorReportes }}</p>
      <div class="report-tabs" role="tablist" aria-label="Reportes">
        <button
          type="button"
          class="report-tab"
          :class="{ 'report-tab-activa': pestanaReportes === 'pendientes' }"
          role="tab"
          :aria-selected="pestanaReportes === 'pendientes'"
          @click="pestanaReportes = 'pendientes'"
        >
          No atendidos
        </button>
        <button
          type="button"
          class="report-tab"
          :class="{ 'report-tab-activa': pestanaReportes === 'atendidos' }"
          role="tab"
          :aria-selected="pestanaReportes === 'atendidos'"
          @click="pestanaReportes = 'atendidos'"
        >
          Atendidos
        </button>
      </div>
      <p v-if="!reportesVisibles.length" class="banner">
        {{ pestanaReportes === 'pendientes' ? 'No hay reportes sin atender.' : 'No hay reportes atendidos.' }}
      </p>
      <article v-for="reporte in reportesVisibles" :key="reporte.id" class="admin-card-wrap reporte-card">
        <button
          type="button"
          class="reporte-abrir"
          :aria-expanded="reporteAbierto === reporte.id"
          @click="abrirReporte(reporte.id)"
        >
          <span>
            <span class="reporte-titulo">
              <strong>{{ reporte.nombre }}</strong>
              <span class="reporte-etiqueta" :class="reporte.leido ? 'reporte-etiqueta-leido' : 'reporte-etiqueta-noleido'">
                {{ reporte.leido ? 'Leído' : 'No leído' }}
              </span>
            </span>
            <span class="reporte-resumen">{{ reporte.tipo }}</span>
          </span>
          <ChevronDown :size="18" class="reporte-flecha" :class="{ 'reporte-flecha-abierta': reporteAbierto === reporte.id }" aria-hidden="true" />
        </button>
        <div v-if="reporteAbierto === reporte.id" class="reporte-detalle">
          <p><strong>Tipo de reporte:</strong> {{ reporte.tipo }}</p>
          <p><strong>Detalle:</strong> {{ reporte.detalle || 'Sin detalle.' }}</p>
          <NuxtLink :to="`/lugares/${reporte.lugarId}`">Ver cancha</NuxtLink>
          <div class="detail-actions">
            <button type="button" class="btn btn-panel" @click="marcarReporte(reporte.id, { atendido: true })">
              <CheckCheck :size="16" aria-hidden="true" /> Atendido
            </button>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Check, CheckCheck, ChevronDown, CirclePause, CirclePlay, Eye, Pencil, RefreshCw, LogOut } from 'lucide-vue-next'
import type { Lugar, ReporteLugar } from '../../shared/lugar'

const { data: estado, refresh: refrescarEstado } = await useEstadoAdmin()
const edicionAbierta = computed(() => Boolean(estado.value?.edicionAbierta))
const sesionAbierta = computed(() => Boolean(estado.value?.sesionAbierta))
const cerrandoSesion = ref(false)
const lugares = ref<Lugar[]>([])
const clave = ref('')
const mensaje = ref('')
const errorAccion = ref(false)
const editandoId = ref('')
const pestanaReportes = ref<'pendientes' | 'atendidos'>('pendientes')
const pestanaCanchas = ref<'publicadas' | 'inactivas'>('publicadas')
const reporteAbierto = ref('')

const pendientes = computed(() => lugares.value.filter((lugar) => lugar.revision === 'pendiente'))
const revisadas = computed(() => lugares.value.filter((lugar) => lugar.revision === 'aprobada'))
const publicadas = computed(() => revisadas.value.filter((lugar) => lugar.activa))
const inactivas = computed(() => revisadas.value.filter((lugar) => !lugar.activa))
const canchasVisibles = computed(() => pestanaCanchas.value === 'publicadas' ? publicadas.value : inactivas.value)
const motivos: Record<string, string> = {
  'datos-viejos': 'Los datos están viejos',
  'datos-incorrectos': 'La dirección u horario no coinciden',
  cerrado: 'La cancha está cerrada'
}
type ReportePanel = ReporteLugar & { lugarId: string; nombre: string }
const reportes = ref<ReportePanel[]>([])
const actualizandoReportes = ref(false)
const actualizandoCanchas = ref(false)
const errorCanchas = ref('')
const errorReportes = ref('')
let turno = 0
let versionCanchas = 0

async function actualizarReportes() {
  const solicitud = ++turno
  actualizandoReportes.value = true
  errorReportes.value = ''
  try {
    const datos = await $fetch('/api/admin/reportes')
    if (solicitud === turno) reportes.value = datos
  } catch {
    if (solicitud === turno) errorReportes.value = 'No se pudieron actualizar los reportes.'
  } finally {
    if (solicitud === turno) actualizandoReportes.value = false
  }
}

async function actualizarCanchas() {
  if (!sesionAbierta.value || actualizandoCanchas.value) return

  const version = versionCanchas

  actualizandoCanchas.value = true
  errorCanchas.value = ''
  try {
    const datos = await $fetch('/api/admin/lugares')
    if (version !== versionCanchas) return

    const editando = lugares.value.find((lugar) => lugar.id === editandoId.value)

    lugares.value = datos.map((lugar) => editando && lugar.id === editandoId.value ? editando : lugar)
  } catch {
    if (version === versionCanchas) errorCanchas.value = 'No se pudieron actualizar las canchas.'
  } finally {
    actualizandoCanchas.value = false
  }
}

const reportesVisibles = computed(() =>
  reportes.value
    .map(r => ({ ...r, tipo: motivos[r.motivo] || r.motivo }))
    .filter((reporte) => pestanaReportes.value === 'atendidos' ? reporte.atendido : !reporte.atendido)
    .sort((a, b) => Number(a.leido) - Number(b.leido) || b.creadoEn.localeCompare(a.creadoEn))
)

async function cargar() {
  if (!sesionAbierta.value) return
  const turnoInicial = turno
  await actualizarCanchas()
  if (turnoInicial === turno) {
    reportes.value = lugares.value.flatMap(l => l.reportes.map(r => ({ ...r, lugarId: l.id, nombre: l.nombre })))
  }
}

function reemplazar(actualizado: Lugar) {
  // Una lectura iniciada antes de guardar ya no representa el estado del panel.
  versionCanchas++
  reportes.value = reportes.value.map(r => r.lugarId === actualizado.id ? { ...r, nombre: actualizado.nombre } : r)
  lugares.value = lugares.value.map((lugar) => lugar.id === actualizado.id ? actualizado : lugar)
}

function abrirEdicion(id: string) {
  editandoId.value = editandoId.value === id ? '' : id
}

async function abrirReporte(id: string) {
  if (reporteAbierto.value === id) {
    reporteAbierto.value = ''
    return
  }
  reporteAbierto.value = id
  const reporte = reportes.value.find((item) => item.id === id)
  if (reporte && !reporte.leido) {
    await marcarReporte(id, { leido: true })
  }
}

async function entrar() {
  mensaje.value = ''
  try {
    await $fetch('/api/admin/acceso', { method: 'POST', body: { password: clave.value } })
    clave.value = ''
    await refrescarEstado()
    if (!sesionAbierta.value) {
      mensaje.value = 'No se pudo confirmar la sesión. Inténtalo de nuevo.'
      return
    }
    await nextTick()
    window.scrollTo(0, 0)
    await cargar()
  } catch (err) {
    errorAccion.value = true
    mensaje.value = (err as { statusCode?: number }).statusCode === 401
      ? 'La contraseña no es correcta.'
      : 'No se pudo cargar el panel. Inténtalo de nuevo.'
  }
}

async function cambiar(id: string, accion: 'aprobar' | 'inactivar' | 'activar') {
  mensaje.value = ''
  errorAccion.value = false
  try {
    const actualizado = await $fetch<Lugar>(`/api/admin/lugares/${id}/estado`, { method: 'POST', body: { accion } })
    reemplazar(actualizado)
  } catch (err: unknown) {
    errorAccion.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo actualizar la cancha.'
  }
}

async function marcarReporte(id: string, cambios: { leido?: boolean; atendido?: boolean }) {
  mensaje.value = ''
  errorAccion.value = false
  try {
    await $fetch(`/api/admin/reportes/${id}`, { method: 'POST', body: cambios })
    await actualizarReportes()
  } catch (err: unknown) {
    errorAccion.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo actualizar el reporte.'
  }
}

async function cerrarSesion() {
  cerrandoSesion.value = true

  try {
    await $fetch('/api/admin/logout', { method: 'POST' })

    window.location.replace('/admin')
  } catch {
    errorAccion.value = true
    mensaje.value = 'No se pudo cerrar la sesión.'
  } finally {
    cerrandoSesion.value = false
  }
}

onMounted(() => {
  cargar()
})
</script>

<style scoped>
.titulo-admin { margin: 0 0 .5rem; }
.titulo-admin h1 { margin: 0; }
.titulo-admin button { min-height: 44px; }
</style>
