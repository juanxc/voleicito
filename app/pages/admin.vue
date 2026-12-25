<template>
  <div class="page">
    <header class="page-header">
      <h1>Revisión de canchas</h1>
      <p class="lead">Aprueba una cancha nueva o inactiva una que ya no deba verse.</p>
    </header>

    <p v-if="!edicionAbierta" class="banner">La revisión está cerrada porque falta la contraseña de administración.</p>

    <form v-else-if="!sesionAbierta" class="register-form" @submit.prevent="entrar">
      <label class="form-field">
        Contraseña
        <input v-model="clave" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="mensaje" class="banner banner-error">{{ mensaje }}</p>
      <button type="submit" class="btn">Entrar</button>
    </form>

    <section v-else>
      <p v-if="mensaje" class="banner" :class="{ 'banner-error': errorAccion }">{{ mensaje }}</p>
      <p v-if="!lugares.length" class="banner">No hay canchas guardadas.</p>
      <article v-for="lugar in lugares" :key="lugar.id" class="admin-card">
        <div>
          <p class="eyebrow">{{ etiquetaEstado(lugar) }}</p>
          <h2>{{ lugar.nombre }}</h2>
          <p>{{ lugar.distrito }} · {{ lugar.direccion }}</p>
        </div>
        <div class="detail-actions">
          <NuxtLink class="btn btn-secondary" :to="`/lugares/${lugar.id}`">Ver ficha</NuxtLink>
          <button v-if="lugar.revision === 'pendiente'" type="button" class="btn" @click="cambiar(lugar.id, 'aprobar')">Aprobar</button>
          <button v-if="lugar.revision === 'aprobada' && lugar.activa" type="button" class="btn btn-secondary" @click="cambiar(lugar.id, 'inactivar')">Inactivar</button>
          <button v-if="lugar.revision === 'aprobada' && !lugar.activa" type="button" class="btn" @click="cambiar(lugar.id, 'activar')">Activar</button>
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

function etiquetaEstado(lugar: Lugar) {
  if (lugar.revision === 'pendiente') return 'En revisión'
  if (!lugar.activa) return 'Inactiva'
  return 'Publicada'
}

async function cargar() {
  if (!sesionAbierta.value) return
  lugares.value = await $fetch<Lugar[]>('/api/admin/lugares')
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
