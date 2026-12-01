<script setup lang="ts">
/** Estado o etiqueta corta. Colores semánticos de humanismo-frontend, con texto ≥ 4.5:1. */
withDefaults(defineProps<{ tono?: 'jade' | 'magenta' | 'cinabrio' | 'ambar' | 'neutro' }>(), {
  tono: 'neutro',
})
</script>

<template>
  <span class="insignia" :class="`insignia--${tono}`"><slot /></span>
</template>

<style scoped>
.insignia {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 6px;
  padding: 0.15rem 0.55rem;
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
}
.insignia--jade {
  background: var(--color-jade-50);
  color: var(--color-jade-800);
}
.insignia--magenta {
  background: var(--color-magenta-50);
  color: #a10052;
}
.insignia--cinabrio {
  background: var(--color-cinabrio-50);
  color: var(--color-cinabrio);
}
.insignia--ambar {
  background: #fff3e0;
  color: #a14400;
}
.insignia--neutro {
  background: #eef0f2;
  color: var(--color-texto-suave);
}
</style>
