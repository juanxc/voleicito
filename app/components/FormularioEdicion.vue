<template>
  <form class="register-form edit-form" @submit.prevent="guardarEdicion">
    <h2>Editar cancha</h2>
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
        <CampoSelect v-model="form.horaDesde" :opciones="opcionesHora(form.horaDesde)" centrar-al-abrir />
      </label>
      <label>
        Hasta
        <CampoSelect v-model="form.horaHasta" :opciones="opcionesHora(form.horaHasta)" centrar-al-abrir />
      </label>
    </div>

    <label class="form-field">
      Nivel
      <CampoSelect v-model="form.nivel" :opciones="NIVELES.map((nivel) => ({ value: nivel, label: nivel }))" />
    </label>
    <label class="form-field">
      Superficie
      <CampoSelect v-model="form.superficie" :opciones="OPCIONES_SUPERFICIE" />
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
      <span class="file-hint">La primera foto se ve en la tarjeta y abre la ficha. El orden se guarda con «Guardar cambios».</span>
      <ul class="photo-edit-list">
        <li v-for="(foto, indice) in fotosOrdenadas" :key="foto.id">
          <img :src="foto.tarjeta" :alt="`${lugar.nombre}, foto ${indice + 1}`" />
          <span class="photo-orden">
            <strong>{{ indice + 1 }}</strong>
            <span v-if="indice === 0" class="photo-primera">Primera</span>
          </span>
          <span class="photo-acciones">
            <button
              v-if="indice > 0"
              type="button"
              class="btn btn-panel"
              @click="ponerPrimera(foto.id)"
            >
              <Star :size="16" aria-hidden="true" /> Poner primera
            </button>
            <button
              type="button"
              class="btn btn-panel btn-secondary"
              :disabled="indice === 0"
              :aria-label="`Subir foto ${indice + 1}`"
              @click="moverFoto(indice, -1)"
            >
              <ArrowUp :size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-panel btn-secondary"
              :disabled="indice === fotosOrdenadas.length - 1"
              :aria-label="`Bajar foto ${indice + 1}`"
              @click="moverFoto(indice, 1)"
            >
              <ArrowDown :size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-panel btn-secondary"
              :disabled="fotosOrdenadas.length <= 1"
              @click="quitarFoto(foto.id)"
            >
              <X :size="16" aria-hidden="true" /> Quitar
            </button>
          </span>
        </li>
      </ul>
    </div>
    <label class="form-field">
      Agregar fotos
      <input class="file-input" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple @change="onFotos" />
      <span class="file-hint">{{ fotosNuevas.length ? `${fotosNuevas.length} foto nueva` : 'Hasta completar 3. JPG, PNG, WebP, HEIC o HEIF, hasta 7 MB cada una.' }}</span>
    </label>

    <p v-if="mensaje" class="banner" :class="{ 'banner-error': errorGuardado }">{{ mensaje }}</p>
    <div class="detail-actions">
      <button type="submit" class="btn" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
      </button>
      <button type="button" class="btn btn-secondary" @click="emit('cerrar')">Cerrar</button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ArrowDown, ArrowUp, Star, X } from 'lucide-vue-next'
import { DIAS, NIVELES, OPCIONES_SUPERFICIE, fotosDe, opcionesHora, type Lugar } from '../../shared/lugar'

const props = defineProps<{ lugar: Lugar }>()
const emit = defineEmits<{
  guardado: [lugar: Lugar]
  cerrar: []
}>()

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
const mensaje = ref('')
const errorGuardado = ref(false)
const lugarActual = ref(props.lugar)
const { lat, lng, actualizarUbicacion, pausarLectura, reanudarLectura } = useUbicacionFormulario(form)
const { nombreOcupado, revisarNombre, limpiarNombre } = useNombreCancha(() => props.lugar.id)

const fotos = computed(() => fotosDe(lugarActual.value))
const ordenFotos = ref<string[]>([])
const fotosOrdenadas = computed(() => {
  const porId = new Map(fotos.value.map((foto) => [foto.id, foto]))
  const ordenadas = ordenFotos.value.map((fotoId) => porId.get(fotoId)).filter((foto) => foto !== undefined)
  const resto = fotos.value.filter((foto) => !ordenFotos.value.includes(foto.id))
  return [...ordenadas, ...resto]
})

watch(fotos, (actuales) => {
  const ids = actuales.map((foto) => foto.id)
  ordenFotos.value = [...ordenFotos.value.filter((fotoId) => ids.includes(fotoId)), ...ids.filter((fotoId) => !ordenFotos.value.includes(fotoId))]
}, { immediate: true })

function ponerPrimera(fotoId: string) {
  ordenFotos.value = [fotoId, ...fotosOrdenadas.value.map((foto) => foto.id).filter((id) => id !== fotoId)]
}

function moverFoto(indice: number, paso: number) {
  const ids = fotosOrdenadas.value.map((foto) => foto.id)
  const destino = indice + paso
  const idOrigen = ids[indice]
  const idDestino = ids[destino]
  if (idOrigen === undefined || idDestino === undefined) return
  ids[indice] = idDestino
  ids[destino] = idOrigen
  ordenFotos.value = ids
}

function llenarFormulario(actual: Lugar) {
  pausarLectura()
  form.nombre = actual.nombre
  limpiarNombre()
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
  lat.value = actual.lat
  lng.value = actual.lng
  void nextTick(() => reanudarLectura())
}

watch(() => props.lugar, (actual) => {
  lugarActual.value = actual
  llenarFormulario(actual)
  if (actual.lat == null || actual.lng == null) void actualizarUbicacion()
}, { immediate: true })

function onFotos(event: Event) {
  const input = event.target as HTMLInputElement
  const disponibles = Math.max(0, 3 - fotos.value.length)
  fotosNuevas.value = Array.from(input.files || []).slice(0, disponibles)
}

async function quitarFoto(fotoId: string) {
  mensaje.value = ''
  errorGuardado.value = false
  try {
    lugarActual.value = await $fetch<Lugar>(`/api/lugares/${props.lugar.id}/fotos/${fotoId}`, { method: 'DELETE' })
    emit('guardado', lugarActual.value)
  } catch (err: unknown) {
    errorGuardado.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudo quitar la foto.'
  }
}

async function guardarEdicion() {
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
  if ((lugarActual.value.fotos?.length || 0) > 1) {
    body.set('ordenFotos', fotosOrdenadas.value.map((foto) => foto.id).join(','))
  }
  if (lat.value != null && lng.value != null) {
    body.set('lat', String(lat.value))
    body.set('lng', String(lng.value))
  }

  guardando.value = true
  try {
    let actualizado = await $fetch<Lugar>(`/api/lugares/${props.lugar.id}`, { method: 'PUT', body })
    for (const foto of fotosNuevas.value) {
      const extra = new FormData()
      extra.set('foto', foto)
      actualizado = await $fetch<Lugar>(`/api/lugares/${props.lugar.id}/fotos`, { method: 'POST', body: extra })
    }
    fotosNuevas.value = []
    lugarActual.value = actualizado
    llenarFormulario(actualizado)
    mensaje.value = 'Guardamos los cambios de esta cancha.'
    emit('guardado', actualizado)
  } catch (err: unknown) {
    errorGuardado.value = true
    const fetchError = err as { data?: { statusMessage?: string }; statusMessage?: string }
    mensaje.value = fetchError.data?.statusMessage || fetchError.statusMessage || 'No se pudieron guardar los cambios.'
  } finally {
    guardando.value = false
  }
}
</script>
