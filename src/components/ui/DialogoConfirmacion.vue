<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import BotonAccion from './BotonAccion.vue'

/** Confirmación para acciones que cambian el acceso o cancelan algo. */
const props = withDefaults(
  defineProps<{
    abierto: boolean
    titulo: string
    accion: string
    peligro?: boolean
    cargando?: boolean
  }>(),
  { peligro: false },
)
const emit = defineEmits<{ confirmar: []; cancelar: [] }>()
const dialogo = ref<HTMLDialogElement>()
const id = useId()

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
</script>

<template>
  <dialog
    ref="dialogo"
    class="confirmacion"
    role="alertdialog"
    :aria-labelledby="`${id}-titulo`"
    :aria-describedby="`${id}-texto`"
    @cancel.prevent="emit('cancelar')"
  >
    <h2 :id="`${id}-titulo`" class="text-lg font-semibold">{{ titulo }}</h2>
    <div :id="`${id}-texto`" class="mt-2 text-texto-suave"><slot /></div>
    <div class="mt-6 flex flex-wrap justify-end gap-3">
      <BotonAccion variante="fantasma" @click="emit('cancelar')">Volver</BotonAccion>
      <BotonAccion
        :variante="peligro ? 'peligro' : 'primario'"
        :cargando
        @click="emit('confirmar')"
      >
        {{ accion }}
      </BotonAccion>
    </div>
  </dialog>
</template>

<style scoped>
.confirmacion {
  /* El reset de Tailwind quita el margin: auto que centra el <dialog> */
  margin: auto;
  width: min(28rem, calc(100vw - 2rem));
  border: 1px solid var(--color-borde);
  border-radius: var(--radius-tarjeta);
  padding: 1.5rem;
  background: var(--color-superficie);
  color: var(--color-texto);
  box-shadow: var(--shadow-elevada);
}
.confirmacion::backdrop {
  background: rgb(31 41 51 / 0.45);
}
</style>
