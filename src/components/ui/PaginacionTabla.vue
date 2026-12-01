<script setup lang="ts">
import { PhCaretLeft, PhCaretRight } from '@phosphor-icons/vue'
import type { Pagina } from '@/types/api'

defineProps<{ datos: Pagina<unknown> | null; etiqueta: string }>()
const pagina = defineModel<number>({ required: true })
</script>

<template>
  <nav
    v-if="datos && datos.total > 0"
    class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-texto-suave"
    :aria-label="`Páginas de ${etiqueta}`"
  >
    <p class="tabular">
      {{ datos.from }}–{{ datos.to }} de {{ datos.total.toLocaleString('es-MX') }} {{ etiqueta }}
    </p>
    <div v-if="datos.last_page > 1" class="flex items-center gap-1">
      <button
        type="button"
        class="rounded-[var(--radius-boton)] p-2 hover:bg-black/5 disabled:opacity-40"
        :disabled="pagina <= 1"
        @click="pagina--"
      >
        <span class="sr-only">Página anterior</span>
        <PhCaretLeft :size="18" weight="bold" />
      </button>
      <span class="tabular px-2" aria-current="page"
        >Página {{ pagina }} de {{ datos.last_page }}</span
      >
      <button
        type="button"
        class="rounded-[var(--radius-boton)] p-2 hover:bg-black/5 disabled:opacity-40"
        :disabled="pagina >= datos.last_page"
        @click="pagina++"
      >
        <span class="sr-only">Página siguiente</span>
        <PhCaretRight :size="18" weight="bold" />
      </button>
    </div>
  </nav>
</template>
