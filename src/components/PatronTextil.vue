<script setup lang="ts">
/**
 * Patrón geométrico inspirado en los rombos de los textiles chiapanecos (manual
 * "Humanismo que Transforma": uso sutil, nunca detrás de formularios o tablas).
 */
withDefaults(defineProps<{ opacidad?: number }>(), { opacidad: 0.12 })
const id = `patron-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <svg
    class="pointer-events-none absolute inset-0 h-full w-full"
    aria-hidden="true"
    :style="{ opacity: opacidad }"
  >
    <defs>
      <pattern :id="id" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M24 2 46 24 24 46 2 24Z" fill="none" stroke="#009887" stroke-width="1.5" />
        <path d="M24 12 36 24 24 36 12 24Z" fill="none" stroke="#d3c2b4" stroke-width="1.5" />
        <path d="M24 20 28 24 24 28 20 24Z" fill="#c90166" />
        <path d="M0 0h4M44 0h4M0 48h4M44 48h4" stroke="#d3c2b4" stroke-width="1.5" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" :fill="`url(#${id})`" />
  </svg>
</template>
