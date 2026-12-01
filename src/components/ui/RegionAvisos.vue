<script setup lang="ts">
import { PhCheckCircle, PhWarningCircle, PhX } from '@phosphor-icons/vue'
import { useAvisos } from '@/composables/useAvisos'

const { avisos, cerrar } = useAvisos()
</script>

<template>
  <div
    class="z-aviso pointer-events-none fixed right-4 bottom-4 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    aria-live="polite"
    role="status"
  >
    <TransitionGroup name="aviso">
      <div
        v-for="a in avisos"
        :key="a.id"
        class="pointer-events-auto flex items-start gap-3 rounded-[var(--radius-campo)] bg-noche px-4 py-3 text-[15px] text-white shadow-[var(--shadow-elevada)]"
      >
        <PhCheckCircle
          v-if="a.tipo === 'exito'"
          :size="20"
          weight="fill"
          class="mt-0.5 shrink-0 text-jade"
        />
        <PhWarningCircle v-else :size="20" weight="fill" class="mt-0.5 shrink-0 text-[#ff8a9a]" />
        <p class="flex-1">{{ a.texto }}</p>
        <button
          type="button"
          class="-m-1 rounded p-1 text-noche-texto hover:text-white"
          @click="cerrar(a.id)"
        >
          <span class="sr-only">Cerrar aviso</span>
          <PhX :size="16" weight="bold" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.aviso-enter-active,
.aviso-leave-active {
  transition:
    transform 260ms var(--ease-salida),
    opacity 260ms var(--ease-salida);
}
.aviso-enter-from,
.aviso-leave-to {
  transform: translateY(0.75rem);
  opacity: 0;
}
</style>
