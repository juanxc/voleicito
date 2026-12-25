<template>
  <div class="page detail-page">
    <p v-if="error" class="banner banner-error">No encontramos ese lugar o la API no respondió.</p>
    <article v-else-if="lugar" class="detail-card">
      <div class="detail-photo-wrap">
        <img :src="fotoActual" :alt="lugar.nombre" class="detail-photo" />
        <div v-if="fotos.length > 1" class="photo-carousel">
          <button type="button" class="btn btn-secondary" @click="moverFoto(-1)">Anterior</button>
          <span>{{ indiceFoto + 1 }} de {{ fotos.length }}</span>
          <button type="button" class="btn btn-secondary" @click="moverFoto(1)">Siguiente</button>
        </div>
      </div>
      <div class="detail-body">
        <p class="eyebrow">{{ lugar.distrito }} · {{ superficieLabel }}</p>
        <p v-if="lugar.revision === 'pendiente'" class="banner">Esta cancha está en revisión.</p>
        <p v-else-if="!lugar.activa" class="banner">Esta cancha está inactiva.</p>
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

    <section v-if="lugar && edicionAbierta" class="edit-panel">
      <button
        v-if="!edicionDesbloqueada"
        type="button"
        class="report-bar"
        :aria-expanded="claveVisible"
        @click="claveVisible = !claveVisible"
      >
        Editar lugar
        <span class="report-arrow" aria-hidden="true">▾</span>
      </button>
      <form v-if="claveVisible && !edicionDesbloqueada" class="edit-unlock" @submit.prevent="desbloquearEdicion">
        <label class="form-field">
          Contraseña
          <input v-model="clave" type="password" autocomplete="current-password" required />
        </label>
        <p v-if="claveMensaje" class="banner banner-error">{{ claveMensaje }}</p>
        <button type="submit" class="btn btn-secondary">Continuar</button>
      </form>

      <form v-if="edicionDesbloqueada" class="register-form edit-form" @submit.prevent="guardarEdicion">
        <h2>Editar lugar</h2>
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
        </label>
        <div class="form-field">
          Fotos actuales
          <ul class="photo-edit-list">
            <li v-for="foto in fotos" :key="foto.id">
              <img :src="foto.tarjeta" :alt="lugar.nombre" />
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="fotos.length <= 1"
                @click="quitarFoto(foto.id)"
              >
                Quitar
              </button>
            </li>
          </ul>
        </div>
        <label class="form-field">
          Agregar fotos
          <input class="file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple @change="onFotos" />
          <span class="file-hint">{{ fotosNuevas.length ? `${fotosNuevas.length} foto nueva` : 'Hasta completar 3. JPG, PNG o WebP, hasta 7 MB cada una.' }}</span>
        </label>

        <p v-if="edicionMensaje" class="banner" :class="{ 'banner-error': edicionError }">{{ edicionMensaje }}</p>
        <button type="submit" class="btn btn-block" :disabled="guardando">
          {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </form>
    </section>

    <section v-if="lugar && lugarPublico(lugar)" class="report-panel">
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
import { DIAS, NIVELES, enlaceComoLlegar, enlaceTikTok, fotoFicha, fotosDe, horarioTexto, lugarPublico, type Lugar } from '../../../shared/lugar'

const route = useRoute()
const { data: lugar, error, refresh } = await useFetch<Lugar>(() => `/api/lugares/${route.params.id}`)
const { data: estadoEdicion } = await useFetch<{ edicionAbierta: boolean; sesionAbierta: boolean }>('/api/admin/estado')

const superficieLabel = computed(() => {
  if (!lugar.value) return ''
  if (lugar.value.superficie === 'losa') return 'Losa'
  if (lugar.value.superficie === 'playa') return 'Playa'
  return 'Indoor'
})

const tiktokUrl = computed(() => enlaceTikTok(lugar.value?.tiktok || ''))
const edicionAbierta = computed(() => Boolean(estadoEdicion.value?.edicionAbierta))
const fotos = computed(() => (lugar.value ? fotosDe(lugar.value) : []))
const indiceFoto = ref(0)
const fotoActual = computed(() => (lugar.value ? fotoFicha(lugar.value, indiceFoto.value) : ''))

const claveVisible = ref(false)
const clave = ref('')
const claveMensaje = ref('')
const edicionDesbloqueada = ref(Boolean(estadoEdicion.value?.sesionAbierta))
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
const fotosNuevas = ref<File[]>([])
const guardando = ref(false)
const edicionMensaje = ref('')
const edicionError = ref(false)

const reporteAbierto = ref(false)
const motivo = ref('datos-viejos')
const detalle = ref('')
const reporteMensaje = ref('')
const reporteError = ref(false)

watch(lugar, (actual) => {
  if (actual && edicionDesbloqueada.value) llenarFormulario(actual)
  if (indiceFoto.value >= fotosDe(actual || { foto: '', fotos: [] }).length) indiceFoto.value = 0
})

function moverFoto(paso: number) {
  if (fotos.value.length < 2) return
  indiceFoto.value = (indiceFoto.value + paso + fotos.value.length) % fotos.value.length
}

function llenarFormulario(actual: Lugar) {
  form.nombre = actual.nombre
  form.direccion = actual.direccion
  form.distrito = actual.distrito
  form.dias = [...actual.dias]
  form.horaDesde = actual.horaDesde
  form.horaHasta = actual.horaHasta
  form.nivel = actual.nivel
  form.superficie = actual.superficie
  form.organiza = actual.organiza
  form.tiktok = actual.tiktok
  form.mapsUrl = actual.mapsUrl
}

function onFotos(event: Event) {
  const input = event.target as HTMLInputElement
  const disponibles = Math.max(0, 3 - fotos.value.length)
  fotosNuevas.value = Array.from(input.files || []).slice(0, disponibles)
}

async function desbloquearEdicion() {
  claveMensaje.value = ''
  try {
    await $fetch('/api/admin/acceso', {
      method: 'POST',
      body: { password: clave.value }
    })
    clave.value = ''
    if (lugar.value) llenarFormulario(lugar.value)
    edicionDesbloqueada.value = true
    claveVisible.value = false
  } catch {
    claveMensaje.value = 'La contraseña no es correcta.'
  }
}

async function quitarFoto(fotoId: string) {
  edicionMensaje.value = ''
  edicionError.value = false
  try {
    await $fetch(`/api/lugares/${route.params.id}/fotos/${fotoId}`, { method: 'DELETE' })
    await refresh()
  } catch (err: unknown) {
    edicionError.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    edicionMensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo quitar la foto.'
  }
}

async function guardarEdicion() {
  edicionMensaje.value = ''
  edicionError.value = false
  if (form.dias.length === 0) {
    edicionError.value = true
    edicionMensaje.value = 'Elige al menos un día de juego.'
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

  guardando.value = true
  try {
    await $fetch(`/api/lugares/${route.params.id}`, { method: 'PUT', body })
    for (const foto of fotosNuevas.value) {
      const extra = new FormData()
      extra.set('foto', foto)
      await $fetch(`/api/lugares/${route.params.id}/fotos`, { method: 'POST', body: extra })
    }
    fotosNuevas.value = []
    await refresh()
    if (lugar.value) llenarFormulario(lugar.value)
    edicionMensaje.value = 'Guardamos los cambios de este lugar.'
  } catch (err: unknown) {
    edicionError.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    edicionMensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudieron guardar los cambios.'
  } finally {
    guardando.value = false
  }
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
    reporteMensaje.value = 'Gracias. Guardamos el reporte de este lugar.'
  } catch {
    reporteError.value = true
    reporteMensaje.value = 'No se pudo enviar el reporte.'
  }
}

if (lugar.value && edicionDesbloqueada.value) llenarFormulario(lugar.value)
</script>
