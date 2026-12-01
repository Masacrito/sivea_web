<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <!-- Mientras se revisa si hay sesión: silueta del panel, no una pantalla en blanco -->
  <div
    v-if="!auth.verificada"
    class="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]"
    role="status"
    aria-label="Cargando"
  >
    <div class="hidden bg-noche lg:block" />
    <div class="px-4 py-6 sm:px-6 lg:px-12">
      <div class="h-6 w-40 animate-pulse rounded-md bg-arena/50" />
      <div class="mt-10 max-w-3xl space-y-4">
        <div class="h-7 w-56 animate-pulse rounded-md bg-arena/40" />
        <div class="h-4 w-80 max-w-full animate-pulse rounded-md bg-arena/30" />
      </div>
    </div>
  </div>
  <RouterView v-else />
</template>
