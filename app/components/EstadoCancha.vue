<template>
  <div class="actividad">
    <span class="estado-juego" :class="'estado-' + estado.tipo">{{ estado.texto }}</span>
    <span>{{ estado.detalle }}</span>
    <strong v-if="activo">{{ activo.acepta ? 'Aceptan más jugadores' : 'Grupo completo' }}</strong>
  </div>
</template>

<script setup lang="ts">
import { estadoCancha, type CheckinPublico } from '../../shared/checkin'
import type { Lugar } from '../../shared/lugar'

const props = defineProps<{ lugar: Lugar; semana: number; activo?: CheckinPublico }>()
const estado = computed(() => estadoCancha(props.lugar, props.semana, props.activo))
</script>

<style scoped>
.actividad {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .4rem .6rem;
  margin: .65rem 0;
  font-size: .88rem;
  color: var(--muted);
}
.actividad strong { flex-basis: 100%; color: var(--ink); }
.estado-juego {
  border-radius: 2rem;
  padding: .2rem .65rem;
  font-weight: 700;
  background: #f0eef2;
  color: #554f59;
}
.estado-juego::before {
  display: inline-block;
  content: '';
  width: .48rem;
  height: .48rem;
  background: currentColor;
  border-radius: 50%;
  margin-right: .36rem;
  vertical-align: .05rem;
}
.estado-jugando { color: white; background: var(--brand); }
.estado-horario { color: var(--brand-dark); background: var(--chip); }
.estado-pronto { color: #92400e; background: #ffedd5; }
.estado-hoy { color: #205392; background: #e4efff; }
</style>
