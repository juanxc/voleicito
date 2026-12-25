<template>
  <div class="page register-page">
    <header class="page-header">
      <h1>Registro de Lugar</h1>
      <p class="lead">
        Registra los datos del lugar donde se juega voley, indicar los datos
        exactos para evitar confusiones :).
      </p>
    </header>

    <form class="register-form" @submit.prevent="guardar">
      <label class="form-field">
        Como se llama?
        <input v-model="form.nombre" type="text" required placeholder="Lugar" />
      </label>
      <label class="form-field">
        Donde queda?
        <input v-model="form.direccion" type="text" required placeholder="Dirección" />
      </label>
      <label class="form-field">
        Distrito
        <input v-model="form.distrito" type="text" required placeholder="Distrito" />
      </label>
      <label class="form-field">
        Enlace de Google Maps
        <input v-model="form.mapsUrl" type="url" required placeholder="https://maps.google.com/..." />
      </label>

      <fieldset class="form-field">
        <legend>Qué días se juega?</legend>
        <div class="day-grid">
          <label v-for="dia in DIAS" :key="dia" class="check-pill">
            <input v-model="form.dias" type="checkbox" :value="dia" />
            {{ dia }}
          </label>
        </div>
      </fieldset>

      <div class="time-row">
        <label>
          Desde
          <input v-model="form.horaDesde" type="time" required />
        </label>
        <label>
          Hasta
          <input v-model="form.horaHasta" type="time" required />
        </label>
      </div>

      <label class="form-field">
        Nivel
        <select v-model="form.nivel" required>
          <option v-for="nivel in NIVELES" :key="nivel" :value="nivel">{{ nivel }}</option>
        </select>
      </label>
      <label class="form-field">
        Superficie
        <select v-model="form.superficie" required>
          <option value="losa">Losa</option>
          <option value="playa">Playa</option>
          <option value="indoor">Indoor</option>
        </select>
      </label>
      <label class="form-field">
        Quién organiza? (opcional)
        <input v-model="form.organiza" type="text" placeholder="Nombre o grupo" />
      </label>
      <label class="form-field">
        Cuenta de TikTok (opcional)
        <input v-model="form.tiktok" type="text" placeholder="@usuario o enlace" />
        <span class="file-hint">Si hay cuenta, la ficha muestra el enlace. No detectamos si está en vivo.</span>
      </label>
      <label class="form-field">
        Foto
        <input class="file-input" type="file" accept="image/jpeg,image/png,image/webp" required @change="onFoto" />
        <span class="file-hint">{{ foto ? foto.name : 'Obligatoria. JPG, PNG o WebP, hasta 5 MB.' }}</span>
      </label>

      <p v-if="mensaje" class="banner" :class="{ 'banner-error': errorGuardado }">{{ mensaje }}</p>
      <button type="submit" class="btn btn-block" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Guardar' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { DIAS, NIVELES } from '../../shared/lugar'

const form = reactive({
  nombre: '',
  direccion: '',
  distrito: '',
  dias: [] as string[],
  horaDesde: '18:00',
  horaHasta: '21:00',
  nivel: 'Barrio',
  superficie: 'losa',
  organiza: '',
  tiktok: '',
  mapsUrl: ''
})
const foto = ref<File | null>(null)
const guardando = ref(false)
const mensaje = ref('')
const errorGuardado = ref(false)

function onFoto(event: Event) {
  const input = event.target as HTMLInputElement
  foto.value = input.files?.[0] || null
}

async function guardar() {
  mensaje.value = ''
  errorGuardado.value = false
  if (form.dias.length === 0) {
    errorGuardado.value = true
    mensaje.value = 'Elige al menos un día de juego.'
    return
  }
  if (!foto.value) {
    errorGuardado.value = true
    mensaje.value = 'La foto es obligatoria.'
    return
  }

  const body = new FormData()
  body.set('nombre', form.nombre)
  body.set('direccion', form.direccion)
  body.set('distrito', form.distrito)
  body.set('dias', form.dias.join(','))
  body.set('horaDesde', form.horaDesde)
  body.set('horaHasta', form.horaHasta)
  body.set('nivel', form.nivel)
  body.set('superficie', form.superficie)
  body.set('organiza', form.organiza)
  body.set('tiktok', form.tiktok)
  body.set('mapsUrl', form.mapsUrl)
  body.set('foto', foto.value)

  guardando.value = true
  try {
    const lugar = await $fetch<{ id: string }>('/api', { method: 'POST', body })
    await navigateTo(`/lugares/${lugar.id}`)
  } catch (err: unknown) {
    errorGuardado.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo guardar el lugar. Revisa los datos e intenta otra vez.'
  } finally {
    guardando.value = false
  }
}
</script>
