import { coordenadasDeMapsUrl, esUrlGoogleMaps } from '../../shared/lugar'

export function useUbicacionFormulario(form: { mapsUrl: string; direccion: string; distrito: string }) {
  const lat = ref<number | null>(null)
  const lng = ref<number | null>(null)
  const origen = ref<'enlace' | 'direccion' | null>(null)
  const lecturaPausada = ref(false)
  let pedido = 0
  let temporizador: ReturnType<typeof setTimeout> | null = null

  async function actualizarUbicacion() {
    const mapsUrl = form.mapsUrl.trim()
    const direccion = form.direccion.trim()
    const distrito = form.distrito.trim()
    if (!mapsUrl && !(direccion && distrito)) return

    const locales = mapsUrl ? coordenadasDeMapsUrl(mapsUrl) : null
    if (locales) {
      lat.value = locales.lat
      lng.value = locales.lng
      origen.value = 'enlace'
      return
    }

    if (mapsUrl && !esUrlGoogleMaps(mapsUrl)) return

    const actual = ++pedido
    try {
      const resultado = await $fetch<{ lat: number | null; lng: number | null; origen: 'enlace' | 'direccion' | null }>('/api/ubicacion', {
        query: { mapsUrl, direccion, distrito }
      })
      if (actual !== pedido) return
      if (resultado.lat != null && resultado.lng != null) {
        lat.value = resultado.lat
        lng.value = resultado.lng
        origen.value = resultado.origen
      }
    } catch {
      // Si no se puede leer el enlace, el pin se queda donde estaba.
    }
  }

  function programarActualizacion() {
    if (lecturaPausada.value) return
    if (temporizador) clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      void actualizarUbicacion()
    }, 350)
  }

  function pausarLectura() {
    lecturaPausada.value = true
  }

  function reanudarLectura() {
    lecturaPausada.value = false
  }

  watch(() => form.mapsUrl, () => {
    programarActualizacion()
  })

  watch(() => [form.direccion, form.distrito], () => {
    if (origen.value === 'enlace') return
    programarActualizacion()
  })

  return { lat, lng, origen, actualizarUbicacion, pausarLectura, reanudarLectura }
}
