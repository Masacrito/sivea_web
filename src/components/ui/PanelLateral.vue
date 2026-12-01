<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import { PhX } from '@phosphor-icons/vue'

/**
 * Panel que entra por la derecha para altas y ediciones.
 * Usa <dialog> nativo: atrapa el foco, cierra con Esc y devuelve el foco al botón que lo abrió.
 */
const props = defineProps<{ abierto: boolean; titulo: string; descripcion?: string }>()
const emit = defineEmits<{ cerrar: [] }>()
const dialogo = ref<HTMLDialogElement>()
const idTitulo = useId()

watch(
  () => props.abierto,
  async (abierto) => {
    await nextTick()
    if (!dialogo.value) return
    if (abierto && !dialogo.value.open) dialogo.value.showModal()
    if (!abierto && dialogo.value.open) dialogo.value.close()
  },
  { immediate: true },
)

function alCancelar(e: Event) {
  e.preventDefault()
  emit('cerrar')
}

// Clic en el fondo (fuera de la hoja) también cierra
function alClic(e: MouseEvent) {
  if (e.target === dialogo.value) emit('cerrar')
}
</script>

<template>
  <dialog
    ref="dialogo"
    class="panel"
    :aria-labelledby="idTitulo"
    @cancel="alCancelar"
    @click="alClic"
  >
    <div class="flex h-full flex-col">
      <header class="flex items-start gap-4 border-b border-borde px-6 py-5">
        <div class="min-w-0 flex-1">
          <h2 :id="idTitulo" class="text-lg font-semibold tracking-[-0.01em]">{{ titulo }}</h2>
          <p v-if="descripcion" class="mt-0.5 text-sm text-texto-suave">{{ descripcion }}</p>
        </div>
        <button
          type="button"
          class="-mr-2 rounded-[var(--radius-boton)] p-2 text-texto-suave hover:bg-black/5 hover:text-texto"
          @click="emit('cerrar')"
        >
          <span class="sr-only">Cerrar</span>
          <PhX :size="20" weight="bold" />
        </button>
      </header>
      <div class="flex-1 overflow-y-auto px-6 py-6">
        <slot />
      </div>
      <footer
        v-if="$slots.pie"
        class="flex flex-wrap items-center justify-end gap-3 border-t border-borde bg-fondo px-6 py-4"
      >
        <slot name="pie" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.panel {
  margin: 0 0 0 auto;
  height: 100dvh;
  max-height: 100dvh;
  width: min(32rem, 100vw);
  max-width: 100vw;
  border: 0;
  padding: 0;
  background: var(--color-superficie);
  color: var(--color-texto);
  box-shadow: var(--shadow-elevada);
}
.panel[open] {
  animation: entrar 320ms var(--ease-salida);
}
.panel::backdrop {
  background: rgb(31 41 51 / 0.45);
}
@keyframes entrar {
  from {
    transform: translateX(2rem);
    opacity: 0;
  }
}
</style>
