<script setup lang="ts">
import { PhMagnifyingGlass } from '@phosphor-icons/vue'

defineProps<{ etiqueta: string; marcador?: string }>()
const valor = defineModel<string>({ required: true })
</script>

<template>
  <label class="relative block min-w-[14rem] flex-1">
    <span class="sr-only">{{ etiqueta }}</span>
    <PhMagnifyingGlass
      :size="18"
      weight="bold"
      class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-texto-suave"
    />
    <input v-model="valor" type="search" class="campo pl-10" :placeholder="marcador" />
  </label>
</template>
