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
          <div class="detail-actions">
            <NuxtLink class="btn btn-secondary" :to="`/lugares/${lugar.id}`">Ver ficha</NuxtLink>
            <button type="button" class="btn" @click="cambiar(lugar.id, 'aprobar')">Aprobar</button>
            <button type="button" class="btn btn-secondary" @click="abrirEdicion(lugar.id)">Editar</button>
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
          <div class="detail-actions">
            <NuxtLink class="btn btn-secondary" :to="`/lugares/${lugar.id}`">Ver ficha</NuxtLink>
            <button
              v-if="lugar.activa"
              type="button"
              class="btn btn-secondary"
              @click="cambiar(lugar.id, 'inactivar')"
            >
              Inactivar
            </button>
            <button
              v-else
              type="button"
              class="btn"
              @click="cambiar(lugar.id, 'activar')"
            >
              Reactivar
            </button>
            <button type="button" class="btn btn-secondary" @click="abrirEdicion(lugar.id)">Editar</button>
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
      <p v-if="!reportes.length" class="banner">No hay reportes.</p>
      <article v-for="reporte in reportes" :key="reporte.id" class="admin-card reporte-card">
        <div>
          <p class="reporte-descripcion">{{ reporte.descripcion }}</p>
          <NuxtLink :to="`/lugares/${reporte.lugarId}`">{{ reporte.nombre }}</NuxtLink>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Lugar } from '../../shared/lugar'

const { data: estado, refresh: refrescarEstado } = await useFetch<{ edicionAbierta: boolean; sesionAbierta: boolean }>('/api/admin/estado')
const edicionAbierta = computed(() => Boolean(estado.value?.edicionAbierta))
const sesionAbierta = ref(Boolean(estado.value?.sesionAbierta))
const lugares = ref<Lugar[]>([])
const clave = ref('')
const mensaje = ref('')
const errorAccion = ref(false)
const editandoId = ref('')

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
        descripcion: reporte.detalle.trim() || motivos[reporte.motivo] || reporte.motivo,
        creadoEn: reporte.creadoEn
      }))
    )
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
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

onMounted(() => {
  cargar()
})
</script>
