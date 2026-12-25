<template>
  <section id="cuadroprincipal" class="venue-list">
    <article
      v-for="lugar in lugares"
      :key="lugar.id"
      class="venue-card"
    >
      <img
        :src="lugar.foto"
        :alt="lugar.nombre"
      />
      <ul class="venue-details">
        <li class="venue-name">{{ lugar.nombre }}</li>
        <li>{{ lugar.horario }}</li>
        <li>{{ lugar.direccion }}</li>
        <li>{{ lugar.nivel }}</li>
      </ul>
    </article>
  </section>
</template>

<script setup>
const { data: lugares } = await useFetch('/api', {
  default: () => []
})
</script>
