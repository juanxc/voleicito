export default defineEventHandler(async (event) => {
  if (!edicionConfigurada()) {
    throw createError({ statusCode: 403, statusMessage: 'La edición está cerrada' })
  }

  const body = await readBody<{ password?: string }>(event)
  const password = body?.password || ''
  if (!passwordAdminValida(password)) {
    throw createError({ statusCode: 401, statusMessage: 'La contraseña no es correcta' })
  }

  abrirSesionEdicion(event)
  return { ok: true }
})
