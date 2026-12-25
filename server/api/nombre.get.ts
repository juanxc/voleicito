export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const nombre = String(query.nombre || '')
  const excepto = String(query.excepto || '').trim()
  if (!nombre.trim()) {
    return { ocupado: false }
  }
  return {
    ocupado: await nombreYaUsado(nombre, excepto || undefined, event)
  }
})
