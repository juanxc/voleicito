<template>
  <fieldset class="form-field">
    <legend>¿Qué días se juega?</legend>
    <div class="day-grid">
      <label v-for="dia in opciones" :key="dia" class="check-pill">
        <input v-model="dias" type="checkbox" :value="dia" />
        {{ dia }}
      </label>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { DIAS } from '../../shared/lugar'

const dias = defineModel<string[]>({ required: true })
// El cálculo de horarios usa la semana desde el lunes. Solo cambia el orden visual.
const opciones = [...DIAS.slice(-1), ...DIAS.slice(0, -1)]
</script>
