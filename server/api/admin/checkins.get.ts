export default defineEventHandler(async event => {
  exigirEdicion(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return listarCheckins()
})
