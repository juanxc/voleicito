<template>
  <div v-if="siteKey" ref="contenedor" class="turnstile-box"></div>
  <p v-if="fallo" class="banner banner-error" role="alert">No se pudo cargar la verificación. Vuelve a intentar.</p>
</template>

<script setup lang="ts">
const token = defineModel<string>({ required: true })
const siteKey = String(useRuntimeConfig().public.turnstileSiteKey || '')
const contenedor = ref<HTMLElement>()
const fallo = ref(false)
type Widget = {
  render: (el: HTMLElement, opciones: Record<string, unknown>) => string
  remove: (id: string) => void
}
let id: string | undefined
let script: HTMLScriptElement | null = null
function api() {
  return (window as Window & { turnstile?: Widget }).turnstile
}
function errorCarga() {
  if (!api()) script?.remove()
  token.value = ''
  fallo.value = true
}
function render() {
  if (!contenedor.value) return
  id = api()?.render(contenedor.value, {
    sitekey: siteKey,
    size: contenedor.value.closest('dialog') || contenedor.value.clientWidth < 300 ? 'compact' : 'flexible',
    callback: (valor: string) => { token.value = valor; fallo.value = false },
    'expired-callback': () => { token.value = '' },
    'error-callback': errorCarga
  })
}
onMounted(() => {
  if (!siteKey) return
  if (api()) return render()
  script = document.querySelector('script[data-turnstile]')
  if (!script) {
    script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.dataset.turnstile = 'true'
    document.head.appendChild(script)
  }
  script.addEventListener('load', render)
  script.addEventListener('error', errorCarga)
})
onBeforeUnmount(() => {
  script?.removeEventListener('load', render)
  script?.removeEventListener('error', errorCarga)
  if (id) api()?.remove(id)
})
</script>
