<template>
  <button type="button" class="mini-checkin" :aria-label="'Ampliar foto del check-in de ' + nombre"
    @pointerenter="preparar" @pointerdown="preparar" @focus="preparar" @click="abrir">
    <img ref="mini" :src="base + 'mini'" alt="" width="72" height="54" loading="lazy" decoding="async" />
    <Maximize2 :size="16" aria-hidden="true" />
  </button>
  <dialog ref="visor" aria-label="Foto del check-in" @click.self="visor?.close()">
    <button type="button" class="cerrar" aria-label="Cerrar foto" @click="visor?.close()">
      <X :size="20" aria-hidden="true" />
    </button>
    <canvas ref="previa" width="160" height="120" aria-hidden="true" />
    <img v-if="cargar && !fallo" :src="base + 'grande'" :alt="'Pichanga en ' + nombre"
      :class="{ lista }" @load="lista = true" @error="fallo = true" />
    <span v-if="!lista" role="status">{{ fallo ? 'No se pudo cargar la foto completa' : 'Cargando…' }}</span>
  </dialog>
</template>

<script setup lang="ts">
import { Maximize2, X } from 'lucide-vue-next'
const props = defineProps<{ fotoId: string; nombre: string }>()
const base = computed(() => '/checkins/' + props.fotoId + '/')
const visor = ref<HTMLDialogElement>()
const mini = ref<HTMLImageElement>()
const previa = ref<HTMLCanvasElement>()
const cargar = ref(false)
const lista = ref(false)
const fallo = ref(false)

function preparar() {
  cargar.value = true
}

function abrir() {
  fallo.value = false
  preparar()
  // Reutiliza la miniatura ya descargada sin volver a pedirla al servidor.
  if (!lista.value && mini.value?.naturalWidth) {
    previa.value?.getContext('2d')?.drawImage(mini.value, 0, 0, 160, 120)
  }
  visor.value?.showModal()
}
</script>

<style scoped>
.mini-checkin { position: relative; border: 0; padding: 0; border-radius: .65rem; background: var(--chip); cursor: zoom-in; flex: none; }
.mini-checkin img { display: block; border-radius: inherit; object-fit: cover; }
.mini-checkin svg { position: absolute; right: 3px; bottom: 3px; color: white; background: #271724b3; border-radius: .2rem; padding: 2px; }
dialog { border: 0; border-radius: .9rem; padding: 0; width: min(96vw, 124dvh, 1280px); max-width: none; max-height: none; background: var(--ink); overflow: hidden; }
dialog::backdrop { background: #1c111ee6; }
canvas { display: block; width: 100%; height: auto; }
dialog img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; }
dialog img.lista { opacity: 1; }
.cerrar, dialog span {
  position: absolute;
  z-index: 1;
  color: white;
  background: rgb(42 34 48 / 55%);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  border: 1px solid rgb(255 255 255 / 45%);
  border-radius: 999px;
}
.cerrar { top: .5rem; right: .5rem; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; cursor: pointer; }
.cerrar:focus-visible { outline: 2px solid white; outline-offset: 2px; }
dialog span { bottom: .6rem; left: .6rem; right: .6rem; width: fit-content; padding: .25rem .7rem; font-size: .85rem; }
</style>
