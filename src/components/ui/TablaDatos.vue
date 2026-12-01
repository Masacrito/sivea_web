<script setup lang="ts">
import { PhWarningCircle } from '@phosphor-icons/vue'
import BotonAccion from './BotonAccion.vue'

/**
 * Contenedor de tabla con sus estados: cargando (filas fantasma), error con reintento y vacío.
 * La tabla va en el slot; aquí se le da el estilo institucional (encabezado jade).
 */
defineProps<{
  cargando: boolean
  error: string | null
  vacia: boolean
  titulo: string
  columnas?: number
}>()
const emit = defineEmits<{ reintentar: [] }>()
</script>

<template>
  <section class="tabla-datos" :aria-label="titulo" :aria-busy="cargando">
    <div v-if="error" class="flex flex-col items-start gap-3 px-6 py-10" role="alert">
      <p class="flex items-center gap-2 font-medium text-cinabrio">
        <PhWarningCircle :size="20" weight="bold" /> {{ error }}
      </p>
      <BotonAccion variante="secundario" chico @click="emit('reintentar')"
        >Intentar de nuevo</BotonAccion
      >
    </div>

    <div v-else-if="cargando && vacia" class="space-y-3 px-6 py-6" aria-hidden="true">
      <div class="h-9 rounded-md bg-jade-700/90" />
      <div v-for="n in 6" :key="n" class="h-10 animate-pulse rounded-md bg-fondo" />
    </div>

    <div v-else-if="vacia" class="px-6 py-14 text-center">
      <slot name="vacio" />
    </div>

    <div v-else class="overflow-x-auto" :class="{ 'opacity-60 transition-opacity': cargando }">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.tabla-datos {
  overflow: hidden;
  border: 1px solid var(--color-borde);
  border-radius: var(--radius-tarjeta);
  background: var(--color-superficie);
  box-shadow: var(--shadow-suave);
}
.tabla-datos :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}
/* Encabezado jade (humanismo-frontend) en jade-700 para que el texto blanco pase AA */
.tabla-datos :deep(thead) {
  background: var(--color-jade-700);
  color: #fff;
}
.tabla-datos :deep(th) {
  padding: 0.7rem 1rem;
  text-align: left;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
}
.tabla-datos :deep(td) {
  padding: 0.8rem 1rem;
  border-bottom: 1px solid var(--color-borde);
  vertical-align: middle;
}
.tabla-datos :deep(tbody tr:last-child td) {
  border-bottom: 0;
}
.tabla-datos :deep(tbody tr:hover) {
  background: rgb(0 152 135 / 0.04);
}
</style>
