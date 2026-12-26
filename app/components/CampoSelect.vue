<template>
  <span ref="raiz" class="campo-select" :class="{ 'campo-select-abierto': abierto }">
    <button
      ref="boton"
      type="button"
      class="campo-select-boton"
      aria-haspopup="listbox"
      :aria-expanded="abierto"
      :aria-controls="idLista"
      @click="alternar"
      @keydown="teclaBoton"
    >
      <span :class="{ 'campo-select-vacio': !seleccionada }">{{ seleccionada?.label || placeholder }}</span>
      <span class="campo-select-flecha" aria-hidden="true">▾</span>
    </button>
    <ul
      v-if="abierto"
      :id="idLista"
      ref="lista"
      class="campo-select-lista"
      role="listbox"
      tabindex="-1"
      :aria-activedescendant="`${idLista}-${activo}`"
      @mousedown.prevent
      @click.prevent
      @keydown="teclaLista"
    >
      <li
        v-for="(opcion, indice) in opciones"
        :id="`${idLista}-${indice}`"
        :key="opcion.value"
        role="option"
        class="campo-select-opcion"
        :class="{
          'campo-select-opcion-activa': indice === activo,
          'campo-select-opcion-elegida': opcion.value === modelValue
        }"
        :aria-selected="opcion.value === modelValue"
        @mouseenter="activo = indice"
        @click.prevent="elegir(opcion.value)"
      >
        <span>{{ opcion.label }}</span>
        <span v-if="opcion.value === modelValue" class="campo-select-check" aria-hidden="true">✓</span>
      </li>
    </ul>
  </span>
</template>

<script setup lang="ts">
type OpcionCampo = { value: string; label: string }

const props = withDefaults(defineProps<{
  modelValue: string
  opciones: OpcionCampo[]
  placeholder?: string
  valorInicial?: string
  centrarAlAbrir?: boolean
}>(), { placeholder: 'Elegir' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const idLista = `campo-select-${useId()}`
const raiz = ref<HTMLElement | null>(null)
const boton = ref<HTMLButtonElement | null>(null)
const lista = ref<HTMLUListElement | null>(null)
const abierto = ref(false)
const activo = ref(0)

const seleccionada = computed(() => props.opciones.find((opcion) => opcion.value === props.modelValue))

function indiceActual() {
  const valor = props.modelValue || props.valorInicial || ''
  const indice = props.opciones.findIndex((opcion) => opcion.value === valor)
  return indice === -1 ? 0 : indice
}

async function abrir() {
  activo.value = indiceActual()
  abierto.value = true
  await nextTick()
  lista.value?.focus()
  mostrarActiva(props.centrarAlAbrir)
}

function cerrar(enfocar = true) {
  abierto.value = false
  if (enfocar) boton.value?.focus()
}

function alternar() {
  if (abierto.value) cerrar()
  else void abrir()
}

function elegir(value: string) {
  emit('update:modelValue', value)
  cerrar()
}

function mostrarActiva(centrar = false) {
  void nextTick(() => {
    lista.value?.querySelector<HTMLElement>(`#${CSS.escape(`${idLista}-${activo.value}`)}`)?.scrollIntoView({ block: centrar ? 'center' : 'nearest' })
  })
}

function mover(paso: number) {
  const total = props.opciones.length
  if (!total) return
  activo.value = Math.min(total - 1, Math.max(0, activo.value + paso))
  mostrarActiva()
}

function teclaBoton(event: KeyboardEvent) {
  if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
    event.preventDefault()
    void abrir()
  }
}

function teclaLista(event: KeyboardEvent) {
  const acciones: Record<string, () => void> = {
    ArrowDown: () => mover(1),
    ArrowUp: () => mover(-1),
    PageDown: () => mover(6),
    PageUp: () => mover(-6),
    Home: () => mover(-props.opciones.length),
    End: () => mover(props.opciones.length),
    Enter: () => { const opcion = props.opciones[activo.value]; if (opcion) elegir(opcion.value) },
    ' ': () => { const opcion = props.opciones[activo.value]; if (opcion) elegir(opcion.value) },
    Escape: () => cerrar(),
    Tab: () => cerrar(false)
  }
  const accion = acciones[event.key]
  if (!accion) return
  if (event.key !== 'Tab') event.preventDefault()
  accion()
}

function clicFuera(event: MouseEvent) {
  if (abierto.value && raiz.value && !raiz.value.contains(event.target as Node)) cerrar(false)
}

onMounted(() => document.addEventListener('mousedown', clicFuera))
onBeforeUnmount(() => document.removeEventListener('mousedown', clicFuera))
</script>
