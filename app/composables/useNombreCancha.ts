export function useNombreCancha(exceptoId?: MaybeRefOrGetter<string | undefined>) {
  const nombreOcupado = ref(false)
  let pedido = 0

  function limpiarNombre() {
    pedido += 1
    nombreOcupado.value = false
  }

  async function revisarNombre(nombre: string) {
    const actual = ++pedido
    if (!nombre.trim()) {
      nombreOcupado.value = false
      return false
    }
    try {
      const excepto = toValue(exceptoId)
      const data = await $fetch<{ ocupado: boolean }>('/api/nombre', {
        query: excepto ? { nombre, excepto } : { nombre }
      })
      if (actual !== pedido) return nombreOcupado.value
      nombreOcupado.value = data.ocupado
      return data.ocupado
    } catch {
      if (actual === pedido) nombreOcupado.value = false
      return false
    }
  }

  return { nombreOcupado, revisarNombre, limpiarNombre }
}
