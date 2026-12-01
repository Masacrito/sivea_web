<script setup lang="ts">
/** Logos oficiales juntos: ICHEJA como organismo y SIVEA como sistema. */
withDefaults(defineProps<{ tono?: 'claro' | 'oscuro' }>(), { tono: 'claro' })
const baseUrl = import.meta.env.BASE_URL
</script>

<template>
  <div class="marca-institucional" :class="{ 'marca-sobre-oscuro': tono === 'oscuro' }">
    <img
      :src="`${baseUrl}icheja-transparente.png`"
      alt="ICHEJA, organismo"
      width="1141"
      height="1379"
      class="marca-organismo"
    />
    <span class="marca-divisor" aria-hidden="true" />
    <img
      :src="`${baseUrl}sivea-oficial.png`"
      alt="SIVEA, Sistema Digital de Verificación de Evidencias y Avance Educativo"
      width="832"
      height="768"
      class="marca-sistema"
    />
  </div>
</template>

<style scoped>
.marca-institucional {
  display: inline-flex;
  align-items: center;
  gap: var(--marca-separacion, 0.875rem);
  flex-shrink: 0;
}
.marca-institucional img {
  display: block;
  height: var(--marca-altura, 3.5rem);
  width: auto;
  object-fit: contain;
  flex-shrink: 0;
}
.marca-divisor {
  width: 1px;
  height: calc(var(--marca-altura, 3.5rem) * 0.75);
  background: var(--color-arena);
  flex-shrink: 0;
}
.marca-sobre-oscuro {
  background: var(--color-superficie);
  padding: 0.625rem 0.75rem;
  border-radius: 6px;
}
</style>
