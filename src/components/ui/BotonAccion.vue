<script setup lang="ts">
import { PhCircleNotch } from '@phosphor-icons/vue'

withDefaults(
  defineProps<{
    variante?: 'primario' | 'secundario' | 'peligro' | 'fantasma'
    tipo?: 'button' | 'submit'
    cargando?: boolean
    disabled?: boolean
    chico?: boolean
  }>(),
  { variante: 'primario', tipo: 'button' },
)
</script>

<template>
  <button
    :type="tipo"
    :disabled="disabled || cargando"
    :aria-busy="cargando || undefined"
    class="boton"
    :class="[`boton--${variante}`, { 'boton--chico': chico }]"
  >
    <PhCircleNotch v-if="cargando" :size="16" weight="bold" class="animate-spin" />
    <slot />
  </button>
</template>

<style scoped>
.boton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  border-radius: var(--radius-boton);
  padding: 0.55rem 1.1rem;
  font-weight: 600;
  white-space: nowrap;
  transition:
    background-color 180ms var(--ease-salida),
    border-color 180ms var(--ease-salida),
    transform 180ms var(--ease-salida);
}
.boton:active:not(:disabled) {
  transform: scale(0.98);
}
.boton:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
.boton[aria-busy] {
  cursor: progress;
}
.boton--chico {
  min-height: 2.25rem;
  padding: 0.35rem 0.8rem;
  font-size: 0.875rem;
}
.boton--primario {
  background: var(--color-jade-700);
  color: #fff;
}
.boton--primario:hover:not(:disabled) {
  background: var(--color-jade-800);
}
.boton--secundario {
  border: 1.5px solid var(--color-jade-700);
  color: var(--color-jade-700);
  background: var(--color-superficie);
}
.boton--secundario:hover:not(:disabled) {
  background: var(--color-jade-50);
}
.boton--peligro {
  background: var(--color-cinabrio);
  color: #fff;
}
.boton--peligro:hover:not(:disabled) {
  background: #8f1425;
}
.boton--fantasma {
  color: var(--color-texto-suave);
}
.boton--fantasma:hover:not(:disabled) {
  background: rgb(31 41 51 / 0.05);
  color: var(--color-texto);
}
</style>
