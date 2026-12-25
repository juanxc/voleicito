<template>
  <section id="cuadroprincipal" class="venue-list">
    <article
      v-for="(lugar, index) in lugares"
      :key="lugar.id || index"
      class="venue-card"
    >
      <img
        src="~/assets/canchas/lospinos.jpg"
        alt="Los Pinos"
      />
      <ul class="venue-details">
        <li class="venue-name">{{ lugar.nombre }}</li>
        <li>Martes/Jueves/Domingo {{ lugar.horadesde }} - {{ lugar.horahasta }}</li>
        <li>{{ lugar.direccion }}</li>
        <li>Nivel Barrio</li>
      </ul>
    </article>
  </section>
</template>

<script>
export default {
  name: 'lugar',
  data() {
    return {
      lugares: [],
      errors: []
    }
  },
  mounted() {
    $fetch('http://localhost:4000/api')
      .then((response) => {
        this.lugares = response
      })
      .catch((e) => {
        this.errors.push(e)
      })
  }
}
</script>
