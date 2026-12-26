<template>
  <div class="page">
    <header class="page-header">
      <h1>{{ sesionAbierta ? 'Panel' : 'Ingresar' }}</h1>
      <p class="lead">
        {{ sesionAbierta
          ? 'Aprueba una cancha nueva, inactívala, vuelve a activarla, edita sus datos o revisa los reportes.'
          : 'Ingresa la contraseña de administración para revisar las canchas.' }}
      </p>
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
              <Eye :size="16" aria-hidden="true" /> Ver ficha
            </NuxtLink>
            <button type="button" class="btn btn-panel" @click="cambiar(lugar.id, 'aprobar')">
              <Check :size="16" aria-hidden="true" /> Aprobar
            </button>
            <button type="button" class="btn btn-panel btn-secondary" @click="abrirEdicion(lugar.id)">
              <Pencil :size="16" aria-hidden="true" /> Editar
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

      <h2>Canchas publicadas e inactivas</h2>
      <p v-if="!revisadas.length" class="banner">No hay canchas publicadas.</p>
      <article v-for="lugar in revisadas" :key="lugar.id" class="admin-card-wrap">
        <div class="admin-card">
          <div>
            <p class="eyebrow">{{ lugar.activa ? 'Publicada' : 'Inactiva' }}</p>
            <h2>{{ lugar.nombre }}</h2>
            <p>{{ lugar.distrito }} · {{ lugar.direccion }}</p>
          </div>
          <div class="admin-actions">
            <NuxtLink class="btn btn-panel btn-secondary" :to="`/lugares/${lugar.id}`">
              <Eye :size="16" aria-hidden="true" /> Ver ficha
            </NuxtLink>
            <button
              v-if="lugar.activa"
              type="button"
              class="btn btn-panel btn-secondary"
              @click="cambiar(lugar.id, 'inactivar')"
            >
              <CirclePause :size="16" aria-hidden="true" /> Inactivar
            </button>
            <button
              v-else
              type="button"
              class="btn btn-panel"
              @click="cambiar(lugar.id, 'activar')"
            >
              <CirclePlay :size="16" aria-hidden="true" /> Reactivar
            </button>
            <button type="button" class="btn btn-panel btn-secondary" @click="abrirEdicion(lugar.id)">
              <Pencil :size="16" aria-hidden="true" /> Editar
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

      <h2>Reportes</h2>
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
import { Check, CheckCheck, ChevronDown, CirclePause, CirclePlay, Eye, Pencil } from 'lucide-vue-next'
import type { Lugar } from '../../shared/lugar'

const { data: estado, refresh: refrescarEstado } = await useFetch<{ edicionAbierta: boolean; sesionAbierta: boolean }>('/api/admin/estado')
const edicionAbierta = computed(() => Boolean(estado.value?.edicionAbierta))
const sesionAbierta = ref(Boolean(estado.value?.sesionAbierta))
const lugares = ref<Lugar[]>([])
const clave = ref('')
const mensaje = ref('')
const errorAccion = ref(false)
const editandoId = ref('')
const pestanaReportes = ref<'pendientes' | 'atendidos'>('pendientes')
const reporteAbierto = ref('')

const pendientes = computed(() => lugares.value.filter((lugar) => lugar.revision === 'pendiente'))
const revisadas = computed(() => lugares.value.filter((lugar) => lugar.revision === 'aprobada'))
const motivos: Record<string, string> = {
  'datos-viejos': 'Los datos están viejos',
  'datos-incorrectos': 'La dirección u horario no coinciden',
  cerrado: 'La cancha está cerrada'
}
const reportes = computed(() =>
  lugares.value
    .flatMap((lugar) =>
      (lugar.reportes || []).map((reporte) => ({
        id: reporte.id,
        lugarId: lugar.id,
        nombre: lugar.nombre,
        tipo: motivos[reporte.motivo] || reporte.motivo,
        detalle: reporte.detalle,
        leido: Boolean(reporte.leido),
        atendido: Boolean(reporte.atendido),
        creadoEn: reporte.creadoEn
      }))
    )
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
)
const reportesVisibles = computed(() =>
  reportes.value
    .filter((reporte) => pestanaReportes.value === 'atendidos' ? reporte.atendido : !reporte.atendido)
    .slice()
    .sort((a, b) => Number(a.leido) - Number(b.leido) || b.creadoEn.localeCompare(a.creadoEn))
)

async function cargar() {
  if (!sesionAbierta.value) return
  lugares.value = await $fetch<Lugar[]>('/api/admin/lugares')
}

function reemplazar(actualizado: Lugar) {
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
    sesionAbierta.value = true
    await refrescarEstado()
    await cargar()
  } catch {
    mensaje.value = 'La contraseña no es correcta.'
  }
}

async function cambiar(id: string, accion: 'aprobar' | 'inactivar' | 'activar') {
  mensaje.value = ''
  errorAccion.value = false
  try {
    await $fetch(`/api/admin/lugares/${id}/estado`, { method: 'POST', body: { accion } })
    await cargar()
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
    await cargar()
  } catch (err: unknown) {
    errorAccion.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo actualizar el reporte.'
  }
}

onMounted(() => {
  cargar()
})
</script>
