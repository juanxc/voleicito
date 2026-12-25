<template>
  <div class="page register-page">
    <header class="page-header">
      <h1>Registro de cancha</h1>
      <p class="lead">
        Registra los datos de la cancha donde se juega voley, indicar los datos
        exactos para evitar confusiones :).
      </p>
    </header>

    <p v-if="quedoEnRevision" class="banner">Tu cancha quedó en revisión. Se publica cuando la aprueben.</p>

    <form v-else class="register-form" @submit.prevent="guardar">
      <label class="form-field">
        Como se llama?
        <input
          v-model="form.nombre"
          type="text"
          required
          placeholder="Cancha"
          @input="limpiarNombre"
          @blur="revisarNombre(form.nombre)"
        />
        <p v-if="nombreOcupado" class="banner banner-error">Ya hay una cancha con ese nombre.</p>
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
      <div class="form-field">
        Ubicación en el mapa
        <ClientOnly>
          <MapaPin v-model:lat="lat" v-model:lng="lng" />
        </ClientOnly>
      </div>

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
        Fotos
        <input class="file-input" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple required @change="onFotos" />
        <span class="file-hint">{{ fotos.length ? `${fotos.length} foto${fotos.length === 1 ? '' : 's'}` : 'De 1 a 3 fotos. JPG, PNG, WebP, HEIC o HEIF, hasta 7 MB cada una.' }}</span>
      </label>

      <div v-if="siteKey" ref="turnstileEl" class="turnstile-box"></div>
      <p v-else class="file-hint">Turnstile se activa cuando esté la clave del sitio.</p>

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
const fotos = ref<File[]>([])
const guardando = ref(false)
const mensaje = ref('')
const errorGuardado = ref(false)
const quedoEnRevision = ref(false)
const turnstileEl = ref<HTMLElement | null>(null)
const turnstileToken = ref('')
const siteKey = computed(() => String(useRuntimeConfig().public.turnstileSiteKey || ''))
const { lat, lng } = useUbicacionFormulario(form)
const { nombreOcupado, revisarNombre, limpiarNombre } = useNombreCancha()

function onFotos(event: Event) {
  const input = event.target as HTMLInputElement
  fotos.value = Array.from(input.files || []).slice(0, 3)
}

function cargarTurnstile() {
  if (!siteKey.value || !turnstileEl.value) return
  const w = window as Window & {
    turnstile?: { render: (el: HTMLElement, options: { sitekey: string; callback: (token: string) => void }) => void }
  }
  const render = () => {
    if (!turnstileEl.value || !w.turnstile) return
    turnstileEl.value.innerHTML = ''
    w.turnstile.render(turnstileEl.value, {
      sitekey: siteKey.value,
      callback: (token: string) => {
        turnstileToken.value = token
      }
    })
  }
  if (w.turnstile) {
    render()
    return
  }
  const existente = document.querySelector('script[data-turnstile]')
  if (existente) {
    existente.addEventListener('load', render)
    return
  }
  const script = document.createElement('script')
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  script.async = true
  script.dataset.turnstile = 'true'
  script.addEventListener('load', render)
  document.head.appendChild(script)
}

onMounted(() => {
  cargarTurnstile()
})

async function guardar() {
  mensaje.value = ''
  errorGuardado.value = false
  if (await revisarNombre(form.nombre)) {
    errorGuardado.value = true
    mensaje.value = 'Ya hay una cancha con ese nombre.'
    return
  }
  if (form.dias.length === 0) {
    errorGuardado.value = true
    mensaje.value = 'Elige al menos un día de juego.'
    return
  }
  if (fotos.value.length < 1 || fotos.value.length > 3) {
    errorGuardado.value = true
    mensaje.value = 'Elige entre 1 y 3 fotos.'
    return
  }
  if (siteKey.value && !turnstileToken.value) {
    errorGuardado.value = true
    mensaje.value = 'Completa la verificación antes de registrar.'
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
  if (lat.value != null && lng.value != null) {
    body.set('lat', String(lat.value))
    body.set('lng', String(lng.value))
  }
  body.set('foto', fotos.value[0])
  if (turnstileToken.value) body.set('cf-turnstile-response', turnstileToken.value)

  guardando.value = true
  try {
    const creado = await $fetch<{ id: string; uploadToken: string }>('/api', { method: 'POST', body })
    for (const foto of fotos.value.slice(1)) {
      const extra = new FormData()
      extra.set('foto', foto)
      extra.set('uploadToken', creado.uploadToken)
      await $fetch(`/api/lugares/${creado.id}/fotos`, { method: 'POST', body: extra })
    }
    quedoEnRevision.value = true
  } catch (err: unknown) {
    errorGuardado.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo guardar la cancha. Revisa los datos e intenta otra vez.'
  } finally {
    guardando.value = false
  }
}
</script>
