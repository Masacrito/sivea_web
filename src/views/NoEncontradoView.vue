<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="grid min-h-dvh place-items-center px-6">
    <div class="max-w-md">
      <h1 class="titulo-institucional text-3xl">Página no encontrada</h1>
      <p class="mt-3 text-texto-suave">La dirección no existe o ya no está disponible.</p>
      <RouterLink to="/" class="boton-primario mt-6">Ir al inicio</RouterLink>
    </div>
  </main>
</template>
