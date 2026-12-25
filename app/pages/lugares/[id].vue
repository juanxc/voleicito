<template>
  <div class="page detail-page">
    <p v-if="error" class="banner banner-error">No encontramos ese lugar o la API no respondió.</p>
    <article v-else-if="lugar" class="detail-card">
      <div class="detail-photo-wrap">
        <img :src="lugar.foto" :alt="lugar.nombre" class="detail-photo" />
      </div>
      <div class="detail-body">
        <p class="eyebrow">{{ lugar.distrito }} · {{ superficieLabel }}</p>
        <h1>{{ lugar.nombre }}</h1>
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
        <div class="detail-actions">
          <a class="btn" :href="enlaceComoLlegar(lugar)" target="_blank" rel="noreferrer">Cómo llegar</a>
          <a v-if="tiktokUrl" class="btn btn-secondary" :href="tiktokUrl" target="_blank" rel="noreferrer">Ver cuenta en TikTok</a>
        </div>
      </div>
    </article>

    <section v-if="lugar" class="report-panel">
      <button
        type="button"
        class="report-bar"
        :aria-expanded="reporteAbierto"
        @click="reporteAbierto = !reporteAbierto"
      >
        Reportar algo del lugar
        <span class="report-arrow" aria-hidden="true">▾</span>
      </button>
      <div v-if="reporteAbierto" class="report-box">
      <form @submit.prevent="enviarReporte">
        <label class="form-field">
          Motivo
          <select v-model="motivo" required>
            <option value="datos-viejos">Los datos están viejos</option>
            <option value="datos-incorrectos">La dirección u horario no coinciden</option>
            <option value="cerrado">El lugar está cerrado</option>
          </select>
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
import { enlaceComoLlegar, enlaceTikTok, horarioTexto, type Lugar } from '../../../shared/lugar'

const route = useRoute()
const { data: lugar, error } = await useFetch<Lugar>(() => `/api/lugares/${route.params.id}`)

const superficieLabel = computed(() => {
  if (!lugar.value) return ''
  if (lugar.value.superficie === 'losa') return 'Losa'
  if (lugar.value.superficie === 'playa') return 'Playa'
  return 'Indoor'
})

const tiktokUrl = computed(() => enlaceTikTok(lugar.value?.tiktok || ''))

const reporteAbierto = ref(false)
const motivo = ref('datos-viejos')
const detalle = ref('')
const reporteMensaje = ref('')
const reporteError = ref(false)

async function enviarReporte() {
  reporteMensaje.value = ''
  reporteError.value = false
  try {
    await $fetch(`/api/lugares/${route.params.id}/reportes`, {
      method: 'POST',
      body: { motivo: motivo.value, detalle: detalle.value }
    })
    detalle.value = ''
    reporteMensaje.value = 'Gracias. Guardamos el reporte de este lugar.'
  } catch {
    reporteError.value = true
    reporteMensaje.value = 'No se pudo enviar el reporte.'
  }
}
</script>
