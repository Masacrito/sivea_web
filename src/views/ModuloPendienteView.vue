<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { MODULOS } from '@/navegacion'

const route = useRoute()
const modulo = computed(() => MODULOS.find((m) => m.nombre === route.name))
</script>

<template>
  <div class="max-w-2xl">
    <p class="text-texto-suave">{{ modulo?.descripcion }}</p>
    <div
      class="mt-6 rounded-[var(--radius-tarjeta)] border border-dashed border-arena bg-superficie p-6"
    >
      <p class="font-semibold">Este módulo todavía no está disponible.</p>
      <p class="mt-1 text-sm text-texto-suave">
        Se construye en la etapa {{ modulo?.etapa }} del plan de desarrollo.
      </p>
    </div>
  </div>
</template>
