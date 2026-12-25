<template>
  <NuxtLink :to="`/lugares/${lugar.id}`" class="venue-card">
    <img :src="fotoTarjeta(lugar)" :alt="lugar.nombre" width="1200" height="900" />
    <div class="venue-body">
      <p class="venue-kicker">{{ lugar.distrito }} · {{ superficieLabel }}</p>
      <h3>{{ lugar.nombre }}</h3>
      <p>{{ horarioTexto(lugar) }}</p>
      <p>{{ lugar.direccion }}</p>
      <p class="venue-level">Nivel {{ lugar.nivel }}</p>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { fotoTarjeta, horarioTexto, type Lugar } from '../../shared/lugar'

const props = defineProps<{ lugar: Lugar }>()
const superficieLabel = computed(() => {
  if (props.lugar.superficie === 'losa') return 'Losa'
  if (props.lugar.superficie === 'playa') return 'Playa'
  return 'Indoor'
})
</script>
