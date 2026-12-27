export function useEstadoAdmin() {
  return useFetch<{ edicionAbierta: boolean; sesionAbierta: boolean }>('/api/admin/estado', {
    key: 'estado-admin',
    dedupe: 'defer'
  })
}
