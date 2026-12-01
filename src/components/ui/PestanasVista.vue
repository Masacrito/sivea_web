<script setup lang="ts" generic="T extends string">
/** Pestañas accesibles (patrón tablist): flechas izquierda/derecha cambian de pestaña. */
const props = defineProps<{ opciones: { valor: T; texto: string }[]; etiqueta: string }>()
const activa = defineModel<T>({ required: true })

function mover(e: KeyboardEvent, i: number) {
  const n = props.opciones.length
  const destino =
    e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : -1
  if (destino < 0) return
  e.preventDefault()
  activa.value = props.opciones[destino]!.valor
  const botones = (e.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')
  botones?.[destino]?.focus()
}
</script>

<template>
  <div
    role="tablist"
    :aria-label="etiqueta"
    class="flex gap-1 overflow-x-auto border-b border-borde"
  >
    <button
      v-for="(o, i) in opciones"
      :id="`pestana-${o.valor}`"
      :key="o.valor"
      type="button"
      role="tab"
      :aria-selected="activa === o.valor"
      :aria-controls="`contenido-${o.valor}`"
      :tabindex="activa === o.valor ? 0 : -1"
      class="relative -mb-px border-b-[3px] px-4 py-3 text-[15px] whitespace-nowrap transition-colors"
      :class="
        activa === o.valor
          ? 'border-jade font-semibold text-texto'
          : 'border-transparent text-texto-suave hover:text-texto'
      "
      @click="activa = o.valor"
      @keydown="mover($event, i)"
    >
      {{ o.texto }}
    </button>
  </div>
</template>
