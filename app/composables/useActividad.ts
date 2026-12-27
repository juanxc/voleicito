import { MINUTO, semanaLima, type CheckinPublico } from '../../shared/checkin'

// Una consulta por página, nunca una por tarjeta o marcador.
export function useActividad() {
  const ahora = useState('hora-actividad', () => Date.now())
  const { data, error, refresh, pending } = useFetch<CheckinPublico[]>('/api/checkins', {
    default: () => [], lazy: true
  })
  usePulso(() => {
    ahora.value = Date.now()
    return refresh({ dedupe: 'defer' })
  }, MINUTO)
  onMounted(() => { ahora.value = Date.now() })
  const semana = computed(() => semanaLima(ahora.value))
  const activos = computed(() => new Map((error.value ? [] : data.value || [])
    .filter(c => c.hasta > ahora.value)
    .map(c => [c.lugarId, c])))
  return { semana, activos, errorActividad: error, cargandoActividad: pending }
}

export function usePulso(actualizar: () => void, periodo: number) {
  let timer: ReturnType<typeof setTimeout>
  function visible() {
    if (!document.hidden) actualizar()
  }
  function programar() {
    timer = setTimeout(() => {
      visible()
      programar()
    }, periodo - Date.now() % periodo)
  }
  onMounted(() => {
    programar()
    document.addEventListener('visibilitychange', visible)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', visible)
  })
}
