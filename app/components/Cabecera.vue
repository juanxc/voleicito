<template>
  <header class="site-header">
    <NuxtLink to="/" class="brand"><span aria-hidden="true">🏐</span> Voleicito</NuxtLink>
    <nav class="site-nav" aria-label="Principal">
      <NuxtLink to="/">Canchas</NuxtLink>
      <NuxtLink to="/register">Registrar cancha</NuxtLink>
      <NuxtLink to="/admin" :aria-label="estado?.sesionAbierta ? 'Panel de administración' : 'Admin, acceso de administrador'">
        {{ estado?.sesionAbierta ? 'Panel' : 'Admin' }}
      </NuxtLink>
    </nav>
  </header>
</template>

<script setup lang="ts">
const { data: estado } = await useEstadoAdmin()
</script>
