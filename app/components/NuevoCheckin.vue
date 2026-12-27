<template>
  <button v-if="!visible" ref="boton" type="button" class="btn abrir-checkin" @click="abrir">
    <UsersRound :size="18" aria-hidden="true" /> Estamos jugando aquí
  </button>
  <p v-if="enviado" role="status" class="banner">Check-in enviado. Se publicará cuando lo apruebe el administrador.</p>
  <dialog ref="dialogo" aria-labelledby="titulo-juego" @cancel="siEnviando" @close="cerrar">
    <form v-if="visible" @submit.prevent="enviar">
      <h2 id="titulo-juego" ref="titulo" tabindex="-1">¿Están jugando vóley?</h2>
      <p>{{ lugar.nombre }} · {{ lugar.distrito }}</p>
      <label class="form-field">¿Hasta qué hora jugarán? (Lima)
        <select v-model="hasta" required>
          <option v-for="op in opciones" :key="op.valor" :value="op.valor">{{ op.texto }}</option>
        </select>
      </label>
      <label class="form-field">¿Aceptan más jugadores?
        <select v-model="acepta" required>
          <option disabled value="">Elige una opción</option>
          <option value="si">Sí, pueden sumarse</option>
          <option value="no">No, el grupo está completo</option>
        </select>
      </label>
      <label class="form-field">Nombre (opcional)
        <input v-model.trim="nombre" maxlength="40" autocomplete="given-name" />
      </label>
      <label class="form-field">Comentario (opcional)
        <textarea v-model.trim="comentario" rows="2" maxlength="200"></textarea>
      </label>
      <label class="form-field">Foto de la pichanga (opcional)
        <input ref="archivo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" @change="elegirFoto" />
        <span class="file-hint">Hasta 7 MB. La foto se verá en la ficha solo si se aprueba el check-in y mientras esté activo.</span>
      </label>
      <button v-if="foto" type="button" class="btn btn-secondary" @click="quitarFoto">Quitar foto</button>
      <p>Solo el administrador verá tu nombre y comentario. Si no se aprueba en 30 minutos, la solicitud vence.</p>
      <p v-if="error" class="banner banner-error" role="alert">{{ error }}</p>
      <div class="botones">
        <button type="button" class="btn btn-secondary" :disabled="enviando" @click="dialogo?.close()">Cancelar</button>
        <button type="submit" class="btn" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar' }}</button>
      </div>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { UsersRound } from 'lucide-vue-next'
import { MAX_DURACION, MINUTO, horaLima } from '../../shared/checkin'
import { formatearHora, type Lugar } from '../../shared/lugar'

const props = defineProps<{ lugar: Lugar }>()
const dialogo = ref<HTMLDialogElement>()
const titulo = ref<HTMLElement>()
const boton = ref<HTMLButtonElement>()
const archivo = ref<HTMLInputElement>()
const foto = shallowRef<File>()
const visible = ref(false)
const nombre = ref('')
const comentario = ref('')
const acepta = ref('')
const hasta = ref(0)
const error = ref('')
const enviado = ref(false)
const enviando = ref(false)
const inicio = ref(0)
const opciones = computed(() => {
  const paso = 15 * MINUTO
  const lista = []
  const horaInicio = horaLima(inicio.value)
  for (let t = Math.ceil((inicio.value + 5 * MINUTO) / paso) * paso; t <= inicio.value + MAX_DURACION; t += paso) {
    const hora = horaLima(t)
    lista.push({ valor: t, texto: formatearHora(hora) + (hora < horaInicio ? ' (mañana)' : '') })
  }
  return lista
})

async function abrir() {
  inicio.value = Date.now()
  hasta.value = opciones.value.find(op => op.valor >= inicio.value + 90 * MINUTO)?.valor ?? 0
  error.value = ''
  enviado.value = false
  visible.value = true
  await nextTick()
  if (window.matchMedia('(max-width: 860px)').matches) dialogo.value?.show()
  else dialogo.value?.showModal()
  titulo.value?.focus({ preventScroll: true })
}

function siEnviando(event: Event) {
  if (enviando.value) event.preventDefault()
}

async function cerrar() {
  visible.value = false
  foto.value = undefined
  acepta.value = nombre.value = comentario.value = ''
  await nextTick()
  boton.value?.focus()
}

function quitarFoto() {
  foto.value = undefined
  if (archivo.value) archivo.value.value = ''
  error.value = ''
}

function elegirFoto() {
  foto.value = archivo.value?.files?.[0]
  error.value = ''
  if (foto.value && foto.value.size > 7_000_000) {
    quitarFoto()
    error.value = 'La foto supera los 7 MB. Elige otra más pequeña.'
  }
}

async function enviar() {
  if (enviando.value) return
  if (hasta.value <= Date.now()) {
    error.value = 'Elige una hora posterior a la actual.'
    inicio.value = Date.now()
    return
  }
  enviando.value = true
  error.value = ''
  const body = new FormData()
  body.set('hasta', String(hasta.value))
  body.set('acepta', acepta.value)
  body.set('nombre', nombre.value)
  body.set('comentario', comentario.value)
  if (foto.value) body.set('foto', foto.value)
  try {
    await $fetch('/api/lugares/' + props.lugar.id + '/checkins', { method: 'POST', body })
    enviado.value = true
    dialogo.value?.close()
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    error.value = status === 409 ? 'Hay un check-in reciente en esta cancha. Inténtalo más tarde.'
      : status === 413 ? 'La foto supera los 7 MB.'
      : 'No se pudo enviar. Revisa la hora y la foto e inténtalo de nuevo.'
  } finally {
    enviando.value = false
  }
}
</script>

<style scoped>
.abrir-checkin { margin: .25rem 0 .7rem; min-height: 44px; }
dialog { width: min(26rem, 94vw); max-width: 94vw; max-height: 90dvh; border: 0; border-radius: 1rem; padding: 1.15rem; color: var(--ink); overscroll-behavior: contain; overflow-wrap: anywhere; }
dialog::backdrop { background: #20142199; }
dialog:not(:modal) { position: static; width: 100%; max-height: none; margin: .75rem 0; padding: .9rem; border: 1px solid var(--line); background: var(--paper); }
h2 { font-size: 1.25rem; margin: 0; }
p { font-size: .9rem; color: var(--muted); }
input, select, textarea { font-size: 1rem; min-width: 0; }
input[type=file] { padding: .5rem; }
.botones { display: flex; flex-wrap: wrap; gap: .6rem; }
.botones button { flex: 1; min-height: 44px; padding-inline: .6rem; }
@media(max-width: 480px) { .abrir-checkin { width: 100%; } }
</style>
