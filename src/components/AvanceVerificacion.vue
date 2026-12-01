<script setup lang="ts">
/**
 * Ilustración del panel de login: el avance de verificación de un grupo de educandos
 * en dos módulos (Formativa 1, Formativa 2, Examen final). Se "verifica" una sola vez
 * al cargar, columna por columna, como avanza la revisión. Es el único momento animado.
 * Los datos son fijos y no representan personas reales.
 */
type Estado = 'v' | 'o' | 'p' // verificada, observada, pendiente

const PASOS = ['F1', 'F2', 'Ex', 'F1', 'F2', 'Ex']

const FILAS: { ancho: number; estados: Estado[] }[] = [
  { ancho: 74, estados: 'vvvvvp'.split('') as Estado[] },
  { ancho: 58, estados: 'vvvvpp'.split('') as Estado[] },
  { ancho: 82, estados: 'vovvvv'.split('') as Estado[] },
  { ancho: 66, estados: 'vvvopp'.split('') as Estado[] },
  { ancho: 70, estados: 'vvvvvv'.split('') as Estado[] },
  { ancho: 52, estados: 'vvoppp'.split('') as Estado[] },
]
</script>

<template>
  <figure class="w-full max-w-[28rem]" aria-hidden="true">
    <div
      class="grid items-center gap-x-[6px] gap-y-[10px]"
      style="grid-template-columns: minmax(0, 1fr) repeat(3, 1.6rem) 0.9rem repeat(3, 1.6rem)"
    >
      <span />
      <span class="col-span-3 pb-1 text-center text-[11px] text-texto-suave">Módulo 1</span>
      <span />
      <span class="col-span-3 pb-1 text-center text-[11px] text-texto-suave">Módulo 2</span>

      <span />
      <template v-for="(paso, i) in PASOS" :key="'p' + i">
        <span v-if="i === 3" />
        <span class="text-center text-[11px] font-semibold text-texto-suave">{{ paso }}</span>
      </template>

      <template v-for="(fila, r) in FILAS" :key="r">
        <span class="h-2 rounded-full bg-arena/60" :style="{ width: fila.ancho + '%' }" />
        <template v-for="(e, c) in fila.estados" :key="c">
          <span v-if="c === 3" />
          <span
            class="casilla grid aspect-square place-items-center rounded-[6px]"
            :class="{
              'bg-jade-700 text-white': e === 'v',
              'border-[1.5px] border-magenta bg-magenta-50': e === 'o',
              'border-[1.5px] border-dashed border-[#a8968a] bg-white': e === 'p',
            }"
            :style="{ '--c': c, '--r': r }"
          >
            <svg v-if="e === 'v'" viewBox="0 0 12 12" class="size-3">
              <path
                d="m2.5 6.2 2.2 2.2 4.8-4.8"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span v-else-if="e === 'o'" class="size-1.5 rounded-full bg-magenta" />
          </span>
        </template>
      </template>
    </div>

    <figcaption class="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-texto-suave">
      <span class="inline-flex items-center gap-2"
        ><span class="size-3 rounded-[3px] bg-jade-700" />Verificada</span
      >
      <span class="inline-flex items-center gap-2"
        ><span class="size-3 rounded-[3px] border-[1.5px] border-magenta bg-magenta-50" />Con
        observación</span
      >
      <span class="inline-flex items-center gap-2"
        ><span
          class="size-3 rounded-[3px] border-[1.5px] border-dashed border-[#a8968a] bg-white"
        />Pendiente</span
      >
    </figcaption>
  </figure>
</template>

<style scoped>
/* Se verifica columna por columna, de arriba hacia abajo, una sola vez */
.casilla {
  animation: verificar 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(300ms + var(--c) * 140ms + var(--r) * 40ms);
}

@keyframes verificar {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .casilla {
    animation: none;
  }
}
</style>
