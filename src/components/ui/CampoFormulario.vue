<script setup lang="ts">
import { useId } from 'vue'

/** Etiqueta + control + ayuda + error, enlazados por id para lectores de pantalla. */
defineProps<{ etiqueta: string; error?: string; ayuda?: string; opcional?: boolean }>()
const id = useId()
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-sm font-medium">
      {{ etiqueta }}
      <span v-if="opcional" class="font-normal text-texto-suave">(opcional)</span>
    </label>
    <slot
      :id="id"
      :invalido="error ? true : undefined"
      :describe="
        [error ? `${id}-error` : '', ayuda ? `${id}-ayuda` : ''].filter(Boolean).join(' ') ||
        undefined
      "
    />
    <p v-if="ayuda && !error" :id="`${id}-ayuda`" class="mt-1 text-[13px] text-texto-suave">
      {{ ayuda }}
    </p>
    <p v-if="error" :id="`${id}-error`" class="mt-1 text-[13px] font-medium text-cinabrio">
      {{ error }}
    </p>
  </div>
</template>
