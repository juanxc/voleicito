<template>
  <NuxtLink :to="`/lugares/${lugar.id}`" class="venue-card">
    <img :src="fotoTarjeta(lugar)" :alt="lugar.nombre" width="640" height="480" decoding="async" :loading="prioritaria ? 'eager' : 'lazy'" />
    <div class="venue-body">
      <p class="venue-kicker">{{ lugar.distrito }} · {{ superficieLabel }}</p>
      <h3>{{ lugar.nombre }}</h3>
      <EstadoCancha :lugar="lugar" :semana="semana" :activo="activo" />
      <p>{{ horarioTexto(lugar) }}</p>
      <p>{{ lugar.direccion }}</p>
      <p class="venue-level">Nivel {{ lugar.nivel }}</p>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { fotoTarjeta, horarioTexto, type Lugar } from '../../shared/lugar'
import type { CheckinPublico } from '../../shared/checkin'

const props = defineProps<{ lugar: Lugar; semana: number; activo?: CheckinPublico; prioritaria: boolean }>()
const superficieLabel = computed(() => {
  if (props.lugar.superficie === 'losa') return 'Losa'
  if (props.lugar.superficie === 'playa') return 'Playa'
  return 'Indoor'
})
</script>
