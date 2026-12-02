<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  PhArrowClockwise,
  PhArrowCounterClockwise,
  PhCopy,
  PhImageBroken,
  PhMagnifyingGlassMinus,
  PhMagnifyingGlassPlus,
} from '@phosphor-icons/vue'
import type { EvidenciaDetalle } from '@/types/api'
import { formatoFecha } from '@/utils/verificaciones'

/**
 * Visor de evidencias: una foto o una hoja del examen a la vez, con zoom y giro
 * (las capturas del examen en papel suelen llegar de lado). Flechas ← → cambian de página.
 */
const props = defineProps<{ evidencias: EvidenciaDetalle[]; examen: boolean }>()

const actual = ref(0)
const zoom = ref(1)
const giro = ref(0)
const fallo = ref<Record<string, boolean>>({})

const ev = computed(() => props.evidencias[actual.value])

// Al girar 90° el ancho y el alto se intercambian: se limita la imagen con las medidas
// del lienzo cruzadas para que la hoja quede completa a la vista.
const lienzo = ref<HTMLElement>()
const deLado = computed(() => giro.value % 180 !== 0)
const limites = computed(() => {
  if (!deLado.value || !lienzo.value) return {}
  const pad = 32
  return {
    maxWidth: `${(lienzo.value.clientHeight - pad) * zoom.value}px`,
    maxHeight: `${(lienzo.value.clientWidth - pad) * zoom.value}px`,
  }
})
const visibles = computed(() => ev.value?.repetida_en.filter((r) => r.id) ?? [])
const ajenas = computed(() => ev.value?.repetida_en.filter((r) => !r.id).length ?? 0)
const nombre = (i: number) =>
  props.examen ? `Hoja ${props.evidencias[i]?.pagina ?? i + 1}` : `Foto ${i + 1}`
watch(actual, () => {
  zoom.value = 1
  giro.value = 0
})

const acercar = (paso: number) =>
  (zoom.value = Math.min(4, Math.max(1, +(zoom.value + paso).toFixed(2))))
const girar = (grados: number) => (giro.value = (giro.value + grados + 360) % 360)

function teclas(e: KeyboardEvent) {
  const n = props.evidencias.length
  if (e.key === 'ArrowRight') actual.value = (actual.value + 1) % n
  else if (e.key === 'ArrowLeft') actual.value = (actual.value - 1 + n) % n
  else if (e.key === '+' || e.key === '=') acercar(0.5)
  else if (e.key === '-') acercar(-0.5)
  else if (e.key.toLowerCase() === 'r') girar(90)
  else return
  e.preventDefault()
}

const peso = (b: number | null) => (b ? `${Math.round(b / 1024).toLocaleString('es-MX')} KB` : null)
const ORIGEN = { camara: 'Cámara', galeria: 'Galería', escaner: 'Escáner' } as const
</script>

<template>
  <section
    class="overflow-hidden rounded-[var(--radius-tarjeta)] border border-borde bg-superficie"
    :aria-label="examen ? 'Capturas del examen' : 'Fotos de la evaluación'"
  >
    <p v-if="!evidencias.length" class="px-6 py-10 text-center text-texto-suave">Sin evidencias.</p>

    <template v-else>
      <!-- Páginas -->
      <div class="flex flex-wrap items-center gap-2 border-b border-borde px-4 py-3">
        <div role="tablist" :aria-label="examen ? 'Hojas' : 'Fotos'" class="flex flex-wrap gap-1.5">
          <button
            v-for="(e, i) in evidencias"
            :key="e.id"
            role="tab"
            type="button"
            :aria-selected="i === actual"
            :tabindex="i === actual ? 0 : -1"
            class="flex items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1 text-sm transition-colors"
            :class="
              i === actual
                ? 'border-jade-700 bg-jade-50 font-semibold text-jade-800'
                : 'border-borde hover:border-[#8a929e]'
            "
            @click="actual = i"
            @keydown="teclas"
          >
            {{ nombre(i) }}
            <PhCopy
              v-if="e.repetida_en.length"
              :size="14"
              weight="bold"
              class="text-cinabrio"
              aria-label="repetida"
            />
          </button>
        </div>
        <div
          class="ml-auto flex items-center gap-1"
          role="toolbar"
          aria-label="Ajustes de la imagen"
        >
          <button type="button" class="herramienta" :disabled="zoom <= 1" @click="acercar(-0.5)">
            <PhMagnifyingGlassMinus :size="18" weight="bold" /><span class="sr-only">Alejar</span>
          </button>
          <span class="w-12 text-center font-mono text-[13px] tabular" aria-live="polite"
            >{{ Math.round(zoom * 100) }}%</span
          >
          <button type="button" class="herramienta" :disabled="zoom >= 4" @click="acercar(0.5)">
            <PhMagnifyingGlassPlus :size="18" weight="bold" /><span class="sr-only">Acercar</span>
          </button>
          <span class="mx-1 h-5 w-px bg-borde" aria-hidden="true" />
          <button type="button" class="herramienta" @click="girar(-90)">
            <PhArrowCounterClockwise :size="18" weight="bold" /><span class="sr-only"
              >Girar a la izquierda</span
            >
          </button>
          <button type="button" class="herramienta" @click="girar(90)">
            <PhArrowClockwise :size="18" weight="bold" /><span class="sr-only"
              >Girar a la derecha</span
            >
          </button>
        </div>
      </div>

      <!-- Alerta de imagen repetida -->
      <div
        v-if="ev && ev.repetida_en.length"
        class="flex items-start gap-2 border-b border-cinabrio/20 bg-cinabrio-50 px-4 py-3 text-sm text-cinabrio"
        role="alert"
      >
        <PhCopy :size="18" weight="bold" class="mt-0.5 shrink-0" />
        <p>
          Esta imagen es idéntica a la de
          <template v-for="(r, i) in visibles" :key="r.id!">
            <RouterLink
              :to="{ name: 'revision-detalle', params: { id: r.id! } }"
              class="font-mono font-semibold underline underline-offset-2"
              >{{ r.folio }}</RouterLink
            ><template v-if="i < visibles.length - 1">, </template>
          </template>
          <template v-if="ajenas">
            {{ visibles.length ? ' y de ' : '' }}{{ ajenas }}
            {{ ajenas === 1 ? 'registro de otra zona' : 'registros de otras zonas' }}</template
          >. Revisa que no se haya reutilizado.
        </p>
      </div>

      <!-- Imagen -->
      <div
        ref="lienzo"
        class="lienzo relative h-[min(70vh,40rem)] overflow-auto bg-noche"
        tabindex="0"
        :aria-label="`${nombre(actual)}. Usa las flechas para cambiar, + y − para el zoom, R para girar.`"
        @keydown="teclas"
      >
        <div
          v-if="ev && ev.url && !fallo[ev.id]"
          class="grid min-h-full min-w-full place-items-center p-4"
          :style="{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }"
        >
          <img
            :src="ev.url"
            :alt="`${nombre(actual)} del registro`"
            class="object-contain transition-transform duration-300"
            :class="deLado ? '' : 'max-h-full max-w-full'"
            :style="{ transform: `rotate(${giro}deg)`, ...limites }"
            @error="fallo[ev.id] = true"
          />
        </div>
        <div v-else class="grid h-full place-items-center text-center text-noche-texto">
          <p class="flex flex-col items-center gap-2">
            <PhImageBroken :size="36" />
            {{
              ev && !ev.subida_completa
                ? 'La foto todavía no termina de subir desde el teléfono.'
                : 'No se pudo mostrar la imagen. El enlace pudo vencer: recarga la página.'
            }}
          </p>
        </div>
      </div>

      <dl v-if="ev" class="flex flex-wrap gap-x-6 gap-y-1 px-4 py-3 text-[13px] text-texto-suave">
        <div class="flex gap-1">
          <dt>Origen:</dt>
          <dd :class="ev.origen === 'galeria' ? 'font-semibold text-cinabrio' : 'text-texto'">
            {{ ORIGEN[ev.origen] }}
          </dd>
        </div>
        <div v-if="ev.tomada_en" class="flex gap-1">
          <dt>Tomada:</dt>
          <dd class="text-texto tabular">{{ formatoFecha(ev.tomada_en) }}</dd>
        </div>
        <div v-if="ev.ancho && ev.alto" class="flex gap-1">
          <dt>Tamaño:</dt>
          <dd class="text-texto tabular">
            {{ ev.ancho }} × {{ ev.alto
            }}<template v-if="peso(ev.bytes)"> · {{ peso(ev.bytes) }}</template>
          </dd>
        </div>
      </dl>
    </template>
  </section>
</template>

<style scoped>
.herramienta {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-boton);
  color: var(--color-texto);
  transition: background-color 200ms var(--ease-salida);
}
.herramienta:hover:not(:disabled) {
  background: var(--color-fondo);
}
.herramienta:disabled {
  opacity: 0.4;
}
.lienzo:focus-visible {
  outline-offset: -3px;
}
</style>
