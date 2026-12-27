export default defineEventHandler(async (event) => {
  cerrarSesionEdicion(event)
  return { ok: true }
})