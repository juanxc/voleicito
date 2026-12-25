export default defineEventHandler((event) => {
  return {
    edicionAbierta: edicionConfigurada(),
    sesionAbierta: edicionActiva(event)
  }
})
